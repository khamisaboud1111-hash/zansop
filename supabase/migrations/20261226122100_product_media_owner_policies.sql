-- Product listing files must belong to the uploading store. Preserve the
-- legacy account-id paths as well as the new seller-id paths, but never allow
-- other users to overwrite or delete public product photos.
create or replace function public.can_manage_store_media(p_bucket text,p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and case
   when p_bucket='avatars' then split_part(p_name,'/',1)=auth.uid()::text
   when p_bucket in ('seller-logos','seller-banners') then exists(
     select 1 from public.sellers s where s.user_id=auth.uid()
       and split_part(p_name,'/',1) in(s.id::text,auth.uid()::text)
   )
   when p_bucket in ('product-images','product-videos') then exists(
     select 1 from public.sellers s where s.user_id=auth.uid() and s.status='approved'
       and split_part(p_name,'/',1) in(s.id::text,auth.uid()::text)
   )
   when p_bucket='product-media' then split_part(p_name,'/',1)='product-videos' and exists(
     select 1 from public.products p join public.sellers s on s.id=p.seller_id
     where p.id::text=split_part(p_name,'/',2) and s.user_id=auth.uid() and s.status='approved'
   )
   else false end;
$$;
revoke all on function public.can_manage_store_media(text,text) from public,anon;
grant execute on function public.can_manage_store_media(text,text) to authenticated;

-- These older policies accepted arbitrary authenticated upload paths,
-- especially the legacy global DELETE policy and product image UPDATE.
drop policy if exists "Authenticated users can upload product images" on storage.objects;
drop policy if exists "Authenticated users can upload product videos" on storage.objects;
drop policy if exists "Authenticated users can upload seller banners" on storage.objects;
drop policy if exists "Authenticated users can upload seller logos" on storage.objects;
drop policy if exists "Authenticated users can upload their own avatar" on storage.objects;
drop policy if exists "Users can upload their own avatar" on storage.objects;
drop policy if exists "Users can update their own avatar" on storage.objects;
drop policy if exists "Users can delete own uploaded images" on storage.objects;
drop policy if exists "Users can update own uploaded images" on storage.objects;
drop policy if exists "Sellers can delete own product media" on storage.objects;
drop policy if exists "Sellers can update own product media" on storage.objects;
drop policy if exists "Sellers can upload product videos" on storage.objects;
create policy "Owners can upload storefront media" on storage.objects for insert to authenticated
 with check(public.can_manage_store_media(bucket_id,name));
create policy "Owners can update storefront media" on storage.objects for update to authenticated
 using(public.can_manage_store_media(bucket_id,name)) with check(public.can_manage_store_media(bucket_id,name));
create policy "Owners can remove storefront media" on storage.objects for delete to authenticated
 using(public.can_manage_store_media(bucket_id,name));
notify pgrst,'reload schema';

-- Only approved stores may manage catalogue records. Moderation and sales
-- metrics are server-owned, even when a seller bypasses the form.
create or replace function public.guard_product_listing()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if current_user not in ('authenticated','anon') or public.is_admin() then return new; end if;
  if not exists(select 1 from public.sellers s where s.id=new.seller_id and s.user_id=auth.uid() and s.status='approved') then
    raise exception 'Approved store ownership is required' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    if new.status='rejected' or coalesce(new.total_sold,0)<>0 or coalesce(new.average_rating,0)<>0 or coalesce(new.review_count,0)<>0 then
      raise exception 'Moderation and product ratings are managed by the platform' using errcode='42501';
    end if;
  else
    if new.id is distinct from old.id or new.seller_id is distinct from old.seller_id or new.created_at is distinct from old.created_at
      or (pg_trigger_depth()=1 and (new.total_sold is distinct from old.total_sold or new.average_rating is distinct from old.average_rating or new.review_count is distinct from old.review_count))
      or ((old.status='rejected' or new.status='rejected') and new.status is distinct from old.status) then
      raise exception 'Protected product information cannot be edited' using errcode='42501';
    end if;
  end if;
  if new.status='active' and (new.stock_quantity<=0 or new.price<=0) then
    raise exception 'Price and stock must be positive before publishing' using errcode='22023';
  end if;
  return new;
end;$$;
-- Alphabetical trigger order places validation after the existing stock sync.
drop trigger if exists zz_guard_product_listing on public.products;
create trigger zz_guard_product_listing before insert or update on public.products
 for each row execute function public.guard_product_listing();
revoke all on function public.guard_product_listing() from public,anon,authenticated;

-- Draft/rejected product media should not appear in public catalogue queries.
-- Owners and administrators keep their existing management policies.
drop policy if exists "Product images are public" on public.product_images;
create policy "Published product images are public" on public.product_images for select
 using (exists(select 1 from public.products p where p.id=product_id and p.status='active'));

drop policy if exists "Active product videos are public" on public.product_videos;
create policy "Published product videos are public" on public.product_videos for select
 using (is_active and exists(select 1 from public.products p where p.id=product_id and p.status='active'));

drop policy if exists "Sellers manage own product videos" on public.product_videos;
create policy "Sellers manage videos for own products" on public.product_videos for all to authenticated
 using (exists(select 1 from public.products p join public.sellers s on s.id=p.seller_id
    where p.id=product_id and s.id=product_videos.seller_id and s.user_id=auth.uid()))
 with check (exists(select 1 from public.products p join public.sellers s on s.id=p.seller_id
    where p.id=product_id and s.id=product_videos.seller_id and s.user_id=auth.uid() and s.status='approved'));
notify pgrst,'reload schema';
