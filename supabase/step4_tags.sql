-- Stash — Step 4: DB-level guards for tags. Run once in the SQL Editor.

-- 1) The Salary tag can't be deleted (payday reminders depend on it)
drop policy "tags_delete_own" on public.tags;
create policy "tags_delete_own" on public.tags
  for delete to authenticated
  using (user_id = (select auth.uid()) and not is_salary);

-- 2) Users can only change a tag's name and color — never its kind, owner or salary flag.
--    (Stops anyone bypassing the API with the public key and breaking transaction/tag kinds.)
revoke update on public.tags from authenticated, anon;
grant update (name, color) on public.tags to authenticated;
