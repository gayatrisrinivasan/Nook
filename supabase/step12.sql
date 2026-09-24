-- Nook — Step 12: preferred currency, salary schedules, and a Savings tag.
-- Run once in the SQL Editor, right before deploying the Step 12 code.

-- =============================================================
-- 1) PROFILE: preferred currency
-- =============================================================
-- ISO 4217 code. Amounts are stored as integer minor units at 2 decimals
-- (the old "paise"), so only 2-decimal currencies are offered in the UI —
-- adding JPY or KWD would need a data migration, not just a new code here.
alter table public.profiles
  add column currency text not null default 'INR'
    check (currency ~ '^[A-Z]{3}$');

-- =============================================================
-- 2) PROFILE: salary schedule
-- =============================================================
-- `payday` already holds the day of the month for the monthly case. The rest
-- describe the other cadences; only the columns relevant to the chosen
-- frequency are read, so the unused ones stay null.
alter table public.profiles
  add column salary_frequency text not null default 'monthly'
    check (salary_frequency in ('monthly', 'semimonthly', 'weekly', 'fortnightly', 'custom')),
  add column payday_2 smallint check (payday_2 between 1 and 31),        -- semimonthly: the second payday
  add column salary_weekday smallint check (salary_weekday between 0 and 6), -- weekly: 0 = Sunday
  add column salary_interval_days smallint check (salary_interval_days between 1 and 90), -- custom: every N days
  add column salary_anchor date;                                          -- fortnightly/custom: a date a payday fell on

-- Each frequency needs its own fields present; anything else is a bug upstream.
alter table public.profiles
  add constraint profiles_salary_schedule_complete check (
    case salary_frequency
      when 'monthly'     then true
      when 'semimonthly' then payday is not null and payday_2 is not null
      when 'weekly'      then salary_weekday is not null
      when 'fortnightly' then salary_anchor is not null
      when 'custom'      then salary_interval_days is not null and salary_anchor is not null
    end
  );

-- =============================================================
-- 3) TAGS: a Savings tag, alongside the existing Salary one
-- =============================================================
alter table public.tags
  add column is_savings boolean not null default false;

-- Savings is money leaving your spendable balance, so it is always an expense tag.
alter table public.tags
  add constraint tags_savings_is_expense check (not is_savings or kind = 'expense');

-- At most one Savings tag per user (same rule the Salary tag follows in practice).
create unique index tags_user_savings_uniq on public.tags (user_id) where is_savings;

-- Give every existing user one. If they already made a tag called "Savings",
-- promote that instead of creating a duplicate.
insert into public.tags (user_id, name, kind, color, emoji, is_savings)
select p.id, 'Savings', 'expense', '#0ea5e9', '🏦', true
from public.profiles p
where not exists (
  select 1 from public.tags t where t.user_id = p.id and t.is_savings
)
on conflict (user_id, kind, lower(name)) do update set is_savings = true;

-- Neither the Salary nor the Savings tag can be deleted — the payday reminder
-- and the Saved card depend on them existing.
drop policy if exists "tags_delete_own" on public.tags;
create policy "tags_delete_own" on public.tags
  for delete to authenticated
  using (user_id = (select auth.uid()) and not is_salary and not is_savings);

-- New users get one from the start.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);

  insert into public.tags (user_id, name, kind, color, emoji, is_salary, is_savings) values
    (new.id, 'Salary',        'income',  '#16a34a', '💼',   true,  false),
    (new.id, 'Freelance',     'income',  '#22c55e', '🧑‍💻', false, false),
    (new.id, 'Gift',          'income',  '#4ade80', '🎁',   false, false),
    (new.id, 'Other',         'income',  '#86efac', '✨',   false, false),
    (new.id, 'Savings',       'expense', '#0ea5e9', '🏦',   false, true),
    (new.id, 'Food',          'expense', '#f97316', '🍔',   false, false),
    (new.id, 'Groceries',     'expense', '#eab308', '🛒',   false, false),
    (new.id, 'Transport',     'expense', '#3b82f6', '🚕',   false, false),
    (new.id, 'Rent',          'expense', '#8b5cf6', '🏠',   false, false),
    (new.id, 'Bills',         'expense', '#ef4444', '🧾',   false, false),
    (new.id, 'Shopping',      'expense', '#ec4899', '🛍️',  false, false),
    (new.id, 'Entertainment', 'expense', '#14b8a6', '🎬',   false, false),
    (new.id, 'Health',        'expense', '#06b6d4', '💊',   false, false),
    (new.id, 'Other',         'expense', '#9ca3af', '📦',   false, false);

  return new;
end;
$$;

-- =============================================================
-- 4) SUMMARY: savings is its own figure, not spending
-- =============================================================
-- Moving money to Savings is not spending, so it comes out of `expense` and the
-- tag breakdown and gets reported separately. Balances still count it, because
-- the money really did leave the bank or cash pile.
create or replace function public.month_summary(p_month text)  -- 'YYYY-MM'
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with b as (
    select
      to_date(p_month || '-01', 'YYYY-MM-DD')                              as start_d,
      (to_date(p_month || '-01', 'YYYY-MM-DD') + interval '1 month')::date as end_d,
      (to_date(p_month || '-01', 'YYYY-MM-DD') - interval '1 month')::date as prev_d
  ),
  mine as (
    select t.*, coalesce(tg.is_savings, false) as is_savings
    from public.transactions t
    left join public.tags tg on tg.id = t.tag_id
    where t.user_id = (select auth.uid())
  ),
  cur as (
    select m.* from mine m, b where m.occurred_on >= b.start_d and m.occurred_on < b.end_d
  ),
  prev as (
    select m.* from mine m, b where m.occurred_on >= b.prev_d and m.occurred_on < b.start_d
  )
  select jsonb_build_object(
    'income',  (select coalesce(sum(amount), 0) from cur where kind = 'income'),
    'expense', (select coalesce(sum(amount), 0) from cur where kind = 'expense' and not is_savings),
    'savings', (select coalesce(sum(amount), 0) from cur where kind = 'expense' and is_savings),
    'count',   (select count(*) from cur),

    'prev', jsonb_build_object(
      'income',  (select coalesce(sum(amount), 0) from prev where kind = 'income'),
      'expense', (select coalesce(sum(amount), 0) from prev where kind = 'expense' and not is_savings),
      'savings', (select coalesce(sum(amount), 0) from prev where kind = 'expense' and is_savings)
    ),

    -- totals per tag (untagged rows grouped with tag_id = null); Savings is excluded
    -- so the spending breakdown stays pure spending
    'by_tag', (
      select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) from (
        select c.kind, c.tag_id, tg.name, tg.color, tg.emoji, sum(c.amount) as total, count(*) as cnt
        from cur c left join public.tags tg on tg.id = c.tag_id
        where not c.is_savings
        group by c.kind, c.tag_id, tg.name, tg.color, tg.emoji
      ) x
    ),

    'by_method', (
      select coalesce(jsonb_object_agg(method, jsonb_build_object('income', inc_total, 'expense', exp_total)), '{}'::jsonb)
      from (
        select method,
          coalesce(sum(amount) filter (where kind = 'income'), 0)  as inc_total,
          coalesce(sum(amount) filter (where kind = 'expense'), 0) as exp_total
        from cur group by method
      ) mm
    ),

    -- per-day totals (only days that have entries; the API fills the gaps)
    'daily', (
      select coalesce(jsonb_agg(d order by d.day), '[]'::jsonb) from (
        select occurred_on as day,
          coalesce(sum(amount) filter (where kind = 'income'), 0)                      as income,
          coalesce(sum(amount) filter (where kind = 'expense' and not is_savings), 0)  as expense,
          coalesce(sum(amount) filter (where kind = 'expense' and is_savings), 0)      as savings
        from cur group by occurred_on
      ) d
    ),

    -- last 6 months ending at p_month
    'trend', (
      select coalesce(jsonb_agg(t order by t.month), '[]'::jsonb) from (
        select to_char(m.occurred_on, 'YYYY-MM') as month,
          coalesce(sum(m.amount) filter (where m.kind = 'income'), 0)                      as income,
          coalesce(sum(m.amount) filter (where m.kind = 'expense' and not m.is_savings), 0) as expense,
          coalesce(sum(m.amount) filter (where m.kind = 'expense' and m.is_savings), 0)     as savings
        from mine m, b
        where m.occurred_on >= (b.start_d - interval '5 months') and m.occurred_on < b.end_d
        group by 1
      ) t
    ),

    -- running bank/cash balance of everything tracked up to the end of p_month.
    -- Savings counts here: the money left the account even though it wasn't spent.
    'balances', (
      select jsonb_build_object(
        'bank', coalesce(sum(case when m.kind = 'income' then m.amount else -m.amount end) filter (where m.method = 'bank'), 0),
        'cash', coalesce(sum(case when m.kind = 'income' then m.amount else -m.amount end) filter (where m.method = 'cash'), 0)
      )
      from mine m, b where m.occurred_on < b.end_d
    )
  );
$$;

revoke execute on function public.month_summary(text) from public, anon;
grant execute on function public.month_summary(text) to authenticated;
