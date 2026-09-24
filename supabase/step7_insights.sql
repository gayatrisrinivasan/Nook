-- Stash — Step 7: insights can be for the whole month ('all') or one tag (scope = tag id)
alter table public.insights add column scope text not null default 'all';
alter table public.insights drop constraint insights_user_id_period_key;
alter table public.insights add constraint insights_user_period_scope_key unique (user_id, period, scope);
