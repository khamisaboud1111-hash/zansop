-- Notification removal was displayed in both portals, but DELETE had no
-- ownership policy. Allow only the recipient to remove their own item.
drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications"
on public.notifications for delete to authenticated
using ((select auth.uid()) = user_id);
