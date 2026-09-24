-- Stash — Step 6: one DB call returns everything the dashboard needs.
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
