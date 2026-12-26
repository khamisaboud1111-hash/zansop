-- A public profile row contains private email, phone and delivery address.
-- Keep the full record available only to its owner and authenticated admins.
-- Public reviews retain their content, using a generic buyer label if the
-- reviewer's profile is not visible. Sellers see the recipient details from
-- their authorized order, not the customer's full account profile.
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Profile owners and admins can read" on public.profiles;
create policy "Profile owners and admins can read"
  on public.profiles for select to authenticated
  using (id=(select auth.uid()) or (select public.is_admin()));
notify pgrst,'reload schema';
