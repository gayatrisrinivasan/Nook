-- ---------- PROFILES (1 row per user, created by trigger) ----------
create table public.profiles (
  id                          uuid primary key references auth.users(id) on delete cascade,
  display_name                text check (char_length(display_name) <= 60),
  interests                   text[] not null default '{}',          -- onboarding tags
  payday                      smallint check (payday between 1 and 31), -- for salary popup
  monthly_saving_goal         bigint not null default 0 check (monthly_saving_goal >= 0),
  onboarded                   boolean not null default false,
  salary_prompt_snoozed_until date,                                   -- popup stays hidden while this is in the future
  created_at                  timestamptz not null default now()
);

-- ---------- TAGS (custom income/expense categories) ----------
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  kind       text not null check (kind in ('income', 'expense')),
  color      text not null default '#888888',
  is_salary  boolean not null default false,                  -- used by salary popup
  created_at timestamptz not null default now()
);
-- no duplicate tag names per user+kind (case-insensitive)
create unique index tags_user_kind_name_uniq on public.tags (user_id, kind, lower(name));

-- users can only change a tag's name and color — never its kind, owner or salary flag
-- (stops anyone bypassing the API with the public key and breaking transaction/tag kinds)
revoke update on public.tags from authenticated, anon;
grant update (name, color) on public.tags to authenticated;

-- ---------- TRANSACTIONS ----------
create table public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('income', 'expense')),
  amount      bigint not null check (amount > 0),              -- paise
  tag_id      uuid references public.tags(id) on delete set null,
  method      text not null default 'bank' check (method in ('bank', 'cash')),
  note        text check (char_length(note) <= 200),
  occurred_on date not null default current_date,
  created_at  timestamptz not null default now()
);
create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_tag_idx on public.transactions (tag_id);

-- ---------- INSIGHTS (cached AI output, one per user per month per scope) ----------
create table public.insights (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period     text not null check (period ~ '^\d{4}-\d{2}$'),  -- e.g. '2026-09'
  scope      text not null default 'all',                     -- 'all' or a tag id
  content    jsonb not null,                                   -- {headline, observations[], tips[]}
  data_hash  text not null,                                    -- regenerate only when data changes
  created_at timestamptz not null default now(),
  unique (user_id, period, scope)
);

-- =============================================================
-- ROW LEVEL SECURITY
-- (select auth.uid()) is wrapped in a subquery so Postgres evaluates it once per query.
-- =============================================================
alter table public.profiles     enable row level security;
alter table public.tags         enable row level security;
alter table public.transactions enable row level security;
alter table public.insights     enable row level security;

-- profiles: read + update own row only (insert is done by the trigger, no delete)
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- tags: full CRUD on own rows
create policy "tags_select_own" on public.tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy "tags_insert_own" on public.tags
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tags_update_own" on public.tags
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- the Salary tag can't be deleted (payday reminders depend on it)
create policy "tags_delete_own" on public.tags
  for delete to authenticated
  using (user_id = (select auth.uid()) and not is_salary);

-- transactions: full CRUD on own rows; tag must belong to you AND match the kind
create policy "tx_select_own" on public.transactions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "tx_insert_own" on public.transactions
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (tag_id is null or exists (
      select 1 from public.tags t
      where t.id = tag_id and t.user_id = (select auth.uid()) and t.kind = transactions.kind
    ))
  );
create policy "tx_update_own" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (tag_id is null or exists (
      select 1 from public.tags t
      where t.id = tag_id and t.user_id = (select auth.uid()) and t.kind = transactions.kind
    ))
  );
create policy "tx_delete_own" on public.transactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- insights: full CRUD on own rows (API upserts through the user's session)
create policy "insights_select_own" on public.insights
  for select to authenticated using (user_id = (select auth.uid()));
create policy "insights_insert_own" on public.insights
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "insights_update_own" on public.insights
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "insights_delete_own" on public.insights
  for delete to authenticated using (user_id = (select auth.uid()));

-- =============================================================
-- NEW USER TRIGGER: create profile + default tags on signup
-- =============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);

  insert into public.tags (user_id, name, kind, color, is_salary) values
    (new.id, 'Salary',        'income',  '#16a34a', true),
    (new.id, 'Freelance',     'income',  '#22c55e', false),
    (new.id, 'Gift',          'income',  '#4ade80', false),
    (new.id, 'Other',         'income',  '#86efac', false),
    (new.id, 'Food',          'expense', '#f97316', false),
    (new.id, 'Groceries',     'expense', '#eab308', false),
    (new.id, 'Transport',     'expense', '#3b82f6', false),
    (new.id, 'Rent',          'expense', '#8b5cf6', false),
    (new.id, 'Bills',         'expense', '#ef4444', false),
    (new.id, 'Shopping',      'expense', '#ec4899', false),
    (new.id, 'Entertainment', 'expense', '#14b8a6', false),
    (new.id, 'Health',        'expense', '#06b6d4', false),
    (new.id, 'Other',         'expense', '#9ca3af', false);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================
-- DASHBOARD SUMMARY: one DB call returns everything the dashboard needs
-- SECURITY INVOKER = runs as the calling user, so RLS still applies.
-- =============================================================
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
    select t.* from public.transactions t where t.user_id = (select auth.uid())
  ),
  cur as (
    select m.* from mine m, b where m.occurred_on >= b.start_d and m.occurred_on < b.end_d
  ),
  prev as (
    select m.* from mine m, b where m.occurred_on >= b.prev_d and m.occurred_on < b.start_d
  )
  select jsonb_build_object(
    'income',  (select coalesce(sum(amount), 0) from cur where kind = 'income'),
    'expense', (select coalesce(sum(amount), 0) from cur where kind = 'expense'),
    'count',   (select count(*) from cur),

    'prev', jsonb_build_object(
      'income',  (select coalesce(sum(amount), 0) from prev where kind = 'income'),
      'expense', (select coalesce(sum(amount), 0) from prev where kind = 'expense')
    ),

    -- totals per tag (untagged rows grouped with tag_id = null)
    'by_tag', (
      select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) from (
        select c.kind, c.tag_id, tg.name, tg.color, sum(c.amount) as total, count(*) as cnt
        from cur c left join public.tags tg on tg.id = c.tag_id
        group by c.kind, c.tag_id, tg.name, tg.color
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
          coalesce(sum(amount) filter (where kind = 'income'), 0)  as income,
          coalesce(sum(amount) filter (where kind = 'expense'), 0) as expense
        from cur group by occurred_on
      ) d
    ),

    -- last 6 months ending at p_month
    'trend', (
      select coalesce(jsonb_agg(t order by t.month), '[]'::jsonb) from (
        select to_char(m.occurred_on, 'YYYY-MM') as month,
          coalesce(sum(m.amount) filter (where m.kind = 'income'), 0)  as income,
          coalesce(sum(m.amount) filter (where m.kind = 'expense'), 0) as expense
        from mine m, b
        where m.occurred_on >= (b.start_d - interval '5 months') and m.occurred_on < b.end_d
        group by 1
      ) t
    ),

    -- running bank/cash balance of everything tracked up to the end of p_month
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

-- =============================================================
-- RESET (only if you need to start over — uncomment and run)
-- =============================================================
-- drop trigger if exists on_auth_user_created on auth.users;
-- drop function if exists public.handle_new_user();
-- drop function if exists public.month_summary(text);
-- drop table if exists public.insights, public.transactions, public.tags, public.profiles cascade;