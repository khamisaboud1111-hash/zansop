-- Settings had controls writing two columns absent from the hosted schema.
-- These are store preferences; checkout still uses its canonical zone rules.
alter table public.sellers
  add column if not exists delivery_zones text[] not null default '{}',
  add column if not exists operating_hours jsonb not null default '{}';

-- Public sellers may create an application only; never accept a client-
-- supplied approval, rating, commission rate or balance on initial insert.
create or replace function public.guard_seller_application()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or (select public.is_admin()) then
    return new;
  end if;
  if new.user_id is distinct from auth.uid()
    or new.status <> 'pending' or new.commission_rate <> 5.00
    or new.total_revenue <> 0 or new.total_sales <> 0
    or new.average_rating <> 0 or new.review_count <> 0
    or new.wallet_balance <> 0 or new.is_featured
    or new.verified_at is not null or new.national_id_verified
    or new.business_license_verified then
    raise exception 'Seller application cannot include privileged fields' using errcode='42501';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_seller_application on public.sellers;
create trigger guard_seller_application before insert on public.sellers
for each row execute function public.guard_seller_application();
revoke execute on function public.guard_seller_application() from public, anon, authenticated;

-- Preserve administrator/service changes and nested trusted ledger/rating
-- trigger writes. Ordinary users cannot overwrite identity or privileged
-- columns. Fail the request rather than silently reporting a fake success.
create or replace function public.protect_seller_financials()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null or (select public.is_admin()) then return new; end if;
  if pg_trigger_depth() > 1 and coalesce(current_setting('app.trusted_update',true),'off')='on' then
    return new;
  end if;
  if new.user_id is distinct from old.user_id or new.id is distinct from old.id
    or new.commission_rate is distinct from old.commission_rate
    or new.total_revenue is distinct from old.total_revenue
    or new.total_sales is distinct from old.total_sales
    or new.average_rating is distinct from old.average_rating
    or new.review_count is distinct from old.review_count
    or new.wallet_balance is distinct from old.wallet_balance
    or new.status is distinct from old.status
    or new.is_featured is distinct from old.is_featured
    or new.verified_at is distinct from old.verified_at
    or new.national_id_verified is distinct from old.national_id_verified
    or new.business_license_verified is distinct from old.business_license_verified then
    raise exception 'Seller protected fields cannot be edited' using errcode='42501';
  end if;
  return new;
end;
$$;
-- Existing sellers_protect_financials refers to the replaced function.
revoke execute on function public.protect_seller_financials() from public, anon, authenticated;
revoke execute on function public.set_trusted_update() from public, anon, authenticated;
revoke execute on function public.clear_trusted_update() from public, anon, authenticated;
notify pgrst, 'reload schema';
