-- The deployed project had only public-approved/owner seller policies.
-- Give administrators the exact read/update capability needed by moderation.
drop policy if exists "Admin moderation read sellers" on public.sellers;
create policy "Admin moderation read sellers" on public.sellers for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "Admin moderation update sellers" on public.sellers;
create policy "Admin moderation update sellers" on public.sellers for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Admin moderation read order items" on public.order_items;
create policy "Admin moderation read order items" on public.order_items for select to authenticated
  using ((select public.is_admin()));

-- The monitoring RPC contains precise online rider locations. Run it under
-- caller permissions so rider and delivery RLS keep other people's locations
-- private, rather than exposing the whole fleet through SECURITY DEFINER.
alter function public.list_online_riders() security invoker;
revoke all on function public.list_online_riders() from public, anon;
grant execute on function public.list_online_riders() to authenticated;

-- Seller uploads are submissions, not moderation decisions. Keep historical
-- documents immutable to sellers; administrators retain their existing policy.
drop policy if exists "Sellers manage own verification docs" on public.seller_verification_documents;
create policy "Sellers read own verification docs"
  on public.seller_verification_documents for select to authenticated
  using (seller_id in (select s.id from public.sellers s where s.user_id = (select auth.uid())));
create policy "Sellers submit pending verification docs"
  on public.seller_verification_documents for insert to authenticated
  with check (
    seller_id in (select s.id from public.sellers s where s.user_id = (select auth.uid()))
    and status = 'pending'
    and reviewer_note is null
  );

-- Invoker security is intentional: the existing admin RLS policies apply and
-- authorization is checked before reading or changing any document.
create or replace function public.review_seller_document(
  p_document_id uuid,
  p_decision text,
  p_reason text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_seller_id uuid;
  v_updated_id uuid;
  v_doc_type text;
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision';
  end if;
  if p_decision = 'rejected' and (nullif(btrim(p_reason), '') is null or length(btrim(p_reason)) > 500) then
    raise exception 'Rejection reason must contain 1-500 characters';
  end if;

  select d.seller_id into v_seller_id from public.seller_verification_documents d where d.id = p_document_id;
  if not found then
    raise exception 'Document not found';
  end if;

  -- Serialize decisions for one seller before recalculating verification flags.
  perform 1 from public.sellers s where s.id = v_seller_id for update;
  if not found then
    raise exception 'Seller not found';
  end if;

  update public.seller_verification_documents as d
  set status = p_decision,
      reviewer_note = case when p_decision = 'rejected' then btrim(p_reason) else null end
  where d.id = p_document_id and d.seller_id = v_seller_id and d.status = 'pending'
  returning d.id, d.doc_type into v_updated_id, v_doc_type;
  if not found then
    raise exception 'Document has already been reviewed';
  end if;

  if p_decision = 'approved' and v_doc_type in ('national_id', 'business_license') then
  update public.sellers as s
  set national_id_verified = case when v_doc_type = 'national_id' then exists (
    select 1 from public.seller_verification_documents d
    where d.seller_id = v_seller_id and d.doc_type = 'national_id' and d.status = 'approved'
  ) else s.national_id_verified end,
  business_license_verified = case when v_doc_type = 'business_license' then exists (
    select 1 from public.seller_verification_documents d
    where d.seller_id = v_seller_id and d.doc_type = 'business_license' and d.status = 'approved'
  ) else s.business_license_verified end
  where s.id = v_seller_id;
  if not found then
    raise exception 'Seller verification flag could not be saved';
  end if;
  end if;
  return v_updated_id;
end;
$$;

revoke all on function public.review_seller_document(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_seller_document(uuid, text, text) to authenticated;
