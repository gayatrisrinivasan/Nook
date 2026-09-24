-- ---------- PROFILES (1 row per user, created by trigger) ----------
create table public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  display_name        text check (char_length(display_name) <= 60),
  interests           text[] not null default '{}',          -- onboarding tags
  payday              smallint check (payday between 1 and 31), -- for salary popup
  monthly_saving_goal bigint not null default 0 check (monthly_saving_goal >= 0),
  onboarded           boolean not null default false,
  created_at          timestamptz not null default now()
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

-- ---------- INSIGHTS (cached AI output, one per user per month) ----------
create table public.insights (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period     text not null check (period ~ '^\d{4}-\d{2}$'),  -- e.g. '2026-09'
  content    jsonb not null,                                   -- {headline, observations[], tips[]}
  data_hash  text not null,                                    -- regenerate only when data changes
  created_at timestamptz not null default now(),
  unique (user_id, period)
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
create policy "tags_delete_own" on public.tags
  for delete to authenticated using (user_id = (select auth.uid()));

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
-- RESET (only if you need to start over — uncomment and run)
-- =============================================================
-- drop trigger if exists on_auth_user_created on auth.users;
-- drop function if exists public.handle_new_user();
-- drop table if exists public.insights, public.transactions, public.tags, public.profiles cascade;