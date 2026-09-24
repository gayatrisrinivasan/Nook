-- Nook — Step 11: titles, tag emojis, title→tag memory.
-- Run once in the SQL Editor, right before deploying the Step 11 code.

-- 1) "What's it for?" — the old note becomes the title
alter table public.transactions rename column note to title;

-- 2) Tag emojis
alter table public.tags add column emoji text not null default '🏷️' check (char_length(emoji) <= 16);

update public.tags set emoji = case
  when kind = 'income'  and lower(name) = 'salary'        then '💼'
  when kind = 'income'  and lower(name) = 'freelance'     then '🧑‍💻'
  when kind = 'income'  and lower(name) = 'gift'          then '🎁'
  when kind = 'income'  and lower(name) = 'other'         then '✨'
  when kind = 'expense' and lower(name) = 'food'          then '🍔'
  when kind = 'expense' and lower(name) = 'groceries'     then '🛒'
  when kind = 'expense' and lower(name) = 'transport'     then '🚕'
  when kind = 'expense' and lower(name) = 'rent'          then '🏠'
  when kind = 'expense' and lower(name) = 'bills'         then '🧾'
  when kind = 'expense' and lower(name) = 'shopping'      then '🛍️'
  when kind = 'expense' and lower(name) = 'entertainment' then '🎬'
  when kind = 'expense' and lower(name) = 'health'        then '💊'
  when kind = 'expense' and lower(name) = 'other'         then '📦'
  else emoji
end;

-- users may now edit name, color AND emoji (still never kind / owner / salary flag)
revoke update on public.tags from authenticated, anon;
grant update (name, color, emoji) on public.tags to authenticated;

-- new users get emojis on their default tags
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);

  insert into public.tags (user_id, name, kind, color, emoji, is_salary) values
    (new.id, 'Salary',        'income',  '#16a34a', '💼', true),
    (new.id, 'Freelance',     'income',  '#22c55e', '🧑‍💻', false),
    (new.id, 'Gift',          'income',  '#4ade80', '🎁', false),
    (new.id, 'Other',         'income',  '#86efac', '✨', false),
    (new.id, 'Food',          'expense', '#f97316', '🍔', false),
    (new.id, 'Groceries',     'expense', '#eab308', '🛒', false),
    (new.id, 'Transport',     'expense', '#3b82f6', '🚕', false),
    (new.id, 'Rent',          'expense', '#8b5cf6', '🏠', false),
    (new.id, 'Bills',         'expense', '#ef4444', '🧾', false),
    (new.id, 'Shopping',      'expense', '#ec4899', '🛍️', false),
    (new.id, 'Entertainment', 'expense', '#14b8a6', '🎬', false),
    (new.id, 'Health',        'expense', '#06b6d4', '💊', false),
    (new.id, 'Other',         'expense', '#9ca3af', '📦', false);

  return new;
end;
$$;

-- 3) Title → tag memory
create table public.title_tags (
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('income', 'expense')),
  title_key    text not null check (char_length(title_key) between 1 and 80), -- normalised title
  tag_id       uuid not null references public.tags(id) on delete cascade,
  uses         int  not null default 1,
  last_used_at timestamptz not null default now(),
  primary key (user_id, kind, title_key)
);
alter table public.title_tags enable row level security;

create policy "title_tags_select_own" on public.title_tags
  for select to authenticated using (user_id = (select auth.uid()));
create policy "title_tags_insert_own" on public.title_tags
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.user_id = (select auth.uid()) and t.kind = title_tags.kind)
  );
create policy "title_tags_update_own" on public.title_tags
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.user_id = (select auth.uid()) and t.kind = title_tags.kind)
  );
create policy "title_tags_delete_own" on public.title_tags
  for delete to authenticated using (user_id = (select auth.uid()));

-- Save / reinforce a title → tag pair. Same tag again = uses+1; different tag = replaced.
create or replace function public.remember_title(p_title text, p_kind text, p_tag uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.title_tags (user_id, kind, title_key, tag_id)
  values ((select auth.uid()), p_kind, left(lower(regexp_replace(btrim(p_title), '\s+', ' ', 'g')), 80), p_tag)
  on conflict (user_id, kind, title_key) do update
    set uses = case when public.title_tags.tag_id = excluded.tag_id then public.title_tags.uses + 1 else 1 end,
        tag_id = excluded.tag_id,
        last_used_at = now();
$$;

-- Best remembered tag for a title: exact match first, then whole-word overlap
-- ("swiggy" matches "swiggy dinner" and vice versa). Returns null if nothing fits.
create or replace function public.suggest_tag_from_memory(p_title text, p_kind text)
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  with k as (select lower(regexp_replace(btrim(p_title), '\s+', ' ', 'g')) as key)
  select tt.tag_id
  from public.title_tags tt, k
  where tt.user_id = (select auth.uid())
    and tt.kind = p_kind
    and (
      tt.title_key = k.key
      or (char_length(tt.title_key) >= 3 and position(' ' || tt.title_key || ' ' in ' ' || k.key || ' ') > 0)
      or (char_length(k.key) >= 3 and position(' ' || k.key || ' ' in ' ' || tt.title_key || ' ') > 0)
    )
  order by (tt.title_key = k.key) desc, char_length(tt.title_key) desc, tt.uses desc, tt.last_used_at desc
  limit 1;
$$;

revoke execute on function public.remember_title(text, text, uuid) from public, anon;
grant execute on function public.remember_title(text, text, uuid) to authenticated;
revoke execute on function public.suggest_tag_from_memory(text, text) from public, anon;
grant execute on function public.suggest_tag_from_memory(text, text) to authenticated;

-- Seed the memory from everything already logged
insert into public.title_tags (user_id, kind, title_key, tag_id, uses, last_used_at)
select user_id, kind, key, (array_agg(tag_id order by created_at desc))[1], count(*), max(created_at)
from (
  select user_id, kind, tag_id, created_at,
         lower(regexp_replace(btrim(title), '\s+', ' ', 'g')) as key
  from public.transactions
  where title is not null and btrim(title) <> '' and tag_id is not null
) x
where char_length(key) <= 80
group by user_id, kind, key
on conflict do nothing;


-- 4) Dashboard summary now includes tag emojis
-- Nook — Step 6 (updated in Step 11: tag emoji): one DB call returns everything the dashboard needs.
-- SECURITY INVOKER = runs as the calling user, so RLS still applies.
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
        select c.kind, c.tag_id, tg.name, tg.color, tg.emoji, sum(c.amount) as total, count(*) as cnt
        from cur c left join public.tags tg on tg.id = c.tag_id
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
