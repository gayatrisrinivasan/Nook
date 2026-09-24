-- Stash — Step 8: remembers "Not yet" / "Don't ask this month" on the salary popup.
-- The popup stays hidden while snoozed_until > today.
alter table public.profiles add column salary_prompt_snoozed_until date;
