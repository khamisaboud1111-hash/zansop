-- Protect offer ownership, account verification and wallet/order transitions.
-- Existing live schema was inspected; these indexes require no duplicate active jobs/earnings.
create unique index if not exists deliveries_one_live_order on public.deliveries(order_id)
where status in ('pending_dispatch','accepted','picked_up');
create unique index if not exists deliveries_one_live_rider on public.deliveries(rider_id)
where rider_id is not null and status in ('pending_dispatch','accepted','picked_up');
create unique index if not exists rider_one_earning_per_delivery on public.rider_transactions(delivery_id)
where delivery_id is not null and type='earning';

-- Raw REST clients must not write offers or cash requests.
drop policy if exists deliveries_rider_update_own on public.deliveries;
drop policy if exists deliveries_seller_create on public.deliveries;
drop policy if exists "Riders request withdrawals" on public.rider_withdrawals;
drop policy if exists rider_profiles_self_insert on public.rider_profiles;
drop policy if exists "Riders can view unassigned deliveries" on public.deliveries;
create policy "Riders can view unassigned deliveries" on public.deliveries for select to authenticated
using (status='pending_dispatch' and rider_id is null and exists (
  select 1 from public.rider_profiles r where r.id=auth.uid() and r.is_verified and r.account_status='active'
));

-- Riders may update their own availability and payout contact, but not verification or balances.
create or replace function public.guard_rider_self_update()
returns trigger language plpgsql set search_path=public as $$
begin
  if current_user in ('anon','authenticated') and not public.is_admin() then
    if new.id is distinct from old.id or new.is_verified is distinct from old.is_verified
      or new.account_status is distinct from old.account_status or new.total_deliveries is distinct from old.total_deliveries
      or new.total_ratings is distinct from old.total_ratings or new.rating_average is distinct from old.rating_average
      or new.wallet_balance is distinct from old.wallet_balance
      or new.national_id is distinct from old.national_id or new.driving_license is distinct from old.driving_license
      or new.motorcycle_registration is distinct from old.motorcycle_registration
      or new.selfie_url is distinct from old.selfie_url or new.license_scan_url is distinct from old.license_scan_url then
      raise exception 'Protected rider information' using errcode='42501';
    end if;
    if new.is_online and (not old.is_verified or old.account_status<>'active') then
      raise exception 'Rider not verified or active' using errcode='42501';
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists guard_rider_self_update on public.rider_profiles;
create trigger guard_rider_self_update before update on public.rider_profiles for each row execute function public.guard_rider_self_update();

-- Atomic claim works for a valid assigned offer as well as the unassigned board.
create or replace function public.claim_delivery(p_delivery_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_row public.deliveries%rowtype; v_rider public.rider_profiles%rowtype;
begin
  select * into v_rider from public.rider_profiles where id=auth.uid() for update;
  if not found or not v_rider.is_verified or not v_rider.is_online or v_rider.account_status<>'active' then
    raise exception 'You must be an active, verified, online rider' using errcode='42501';
  end if;
  select * into v_row from public.deliveries where id=p_delivery_id for update;
  if not found or v_row.status<>'pending_dispatch'
    or (v_row.rider_id is not null and v_row.rider_id<>auth.uid())
    or (v_row.rider_id is not null and v_row.timeout_expires_at is not null and v_row.timeout_expires_at<=now()) then
    raise exception 'Delivery is no longer available' using errcode='P0001';
  end if;
  if exists (select 1 from public.deliveries where rider_id=auth.uid() and id<>p_delivery_id and status in ('pending_dispatch','accepted','picked_up')) then
    raise exception 'Finish your current delivery first' using errcode='P0001';
  end if;
  update public.deliveries set rider_id=auth.uid(),status='accepted',accepted_at=now(),timeout_expires_at=null,updated_at=now()
    where id=p_delivery_id returning * into v_row;
  return to_jsonb(v_row);
end; $$;
revoke all on function public.claim_delivery(uuid) from public,anon;
grant execute on function public.claim_delivery(uuid) to authenticated;

-- Contact details belong only to the assigned rider (or admin).
create or replace function public.get_active_delivery_for_rider(p_rider_id uuid)
returns table(delivery_id uuid,status delivery_status,pickup_lat double precision,pickup_lng double precision,
  delivery_lat double precision,delivery_lng double precision,pickup_address text,delivery_address text,
  delivery_fee integer,customer_name text,customer_phone text)
language sql stable security definer set search_path=public as $$
  select d.id,d.status,st_y(d.pickup_location::geometry),st_x(d.pickup_location::geometry),
    case when d.delivery_location is not null then st_y(d.delivery_location::geometry) end,
    case when d.delivery_location is not null then st_x(d.delivery_location::geometry) end,
    d.pickup_address,d.delivery_address,coalesce(d.delivery_fee,0),
    coalesce(o.delivery_name,bp.full_name,''),coalesce(o.delivery_phone,bp.phone,'')
  from public.deliveries d left join public.orders o on o.id=d.order_id left join public.profiles bp on bp.id=o.buyer_id
  where d.rider_id=p_rider_id and (auth.uid()=p_rider_id or public.is_admin())
    and d.status in ('accepted','picked_up') order by d.updated_at desc limit 1;
$$;
revoke all on function public.get_active_delivery_for_rider(uuid) from public,anon;
grant execute on function public.get_active_delivery_for_rider(uuid) to authenticated;

-- Release stale/declined offers safely; no direct table writes from clients.
create or replace function public.release_rider_offer(p_delivery_id uuid,p_expired boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
  update public.deliveries set rider_id=null,timeout_expires_at=null,distance_meters=null,
    exclusion_list=array_append(coalesce(exclusion_list,'{}'::uuid[]),auth.uid()),updated_at=now()
  where id=p_delivery_id and auth.uid() is not null and rider_id=auth.uid() and status='pending_dispatch'
    and (not p_expired or timeout_expires_at<=now())
  returning id into v_id;
  return v_id is not null;
end; $$;
revoke all on function public.release_rider_offer(uuid,boolean) from public,anon;
grant execute on function public.release_rider_offer(uuid,boolean) to authenticated;

-- Authorised seller dispatch, with database-derived fee, route, order ownership and row locking.
create or replace function public.dispatch_seller_delivery(p_order_id uuid,p_seller_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype; v_seller public.sellers%rowtype; v_delivery public.deliveries%rowtype;
  v_pickup geography; v_match record; v_reused boolean:=false;
begin
  select * into v_seller from public.sellers where id=p_seller_id and user_id=auth.uid();
  if not found then raise exception 'Forbidden seller' using errcode='42501'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or not exists(select 1 from public.order_items where order_id=p_order_id and seller_id=p_seller_id)
    then raise exception 'Order not found' using errcode='42501'; end if;
  if exists(select 1 from public.order_items where order_id=p_order_id and seller_id<>p_seller_id) then
    raise exception 'This order contains multiple shops; contact support to coordinate pickup' using errcode='P0001';
  end if;
  if v_order.status not in ('packed','out_for_delivery') then raise exception 'Pack the order before dispatch' using errcode='P0001'; end if;
  if v_order.payment_method::text not in ('cash_on_delivery','cod') and not coalesce(v_order.payment_confirmed,false) then
    raise exception 'Order payment is not confirmed' using errcode='P0001';
  end if;
  if v_seller.latitude is null or v_seller.longitude is null then raise exception 'Set your shop pickup location first' using errcode='P0001'; end if;
  v_pickup:=st_setsrid(st_makepoint(v_seller.longitude::double precision,v_seller.latitude::double precision),4326)::geography;
  select * into v_delivery from public.deliveries where order_id=p_order_id and status in ('pending_dispatch','accepted','picked_up') for update;
  if found then
    v_reused:=true;
    if v_delivery.status='pending_dispatch' and v_delivery.rider_id is not null and v_delivery.timeout_expires_at<=now() then
      update public.deliveries set rider_id=null,timeout_expires_at=null,updated_at=now() where id=v_delivery.id returning * into v_delivery;
    end if;
  else
    insert into public.deliveries(order_id,seller_id,status,pickup_location,pickup_address,delivery_address,delivery_fee)
    values(p_order_id,p_seller_id,'pending_dispatch',v_pickup,coalesce(nullif(v_seller.location_label,''),nullif(v_seller.location_area,''),v_seller.store_name),
           v_order.delivery_address,v_order.delivery_fee) returning * into v_delivery;
  end if;
  if v_delivery.status='pending_dispatch' and v_delivery.rider_id is null then
    select * into v_match from public.find_nearest_available_rider(v_pickup,coalesce(v_delivery.exclusion_list,'{}'::uuid[])) limit 1;
    if found then
      begin
        update public.deliveries set rider_id=v_match.rider_id,distance_meters=round(v_match.distance_meters)::integer,
          timeout_expires_at=now()+interval '30 seconds',updated_at=now()
          where id=v_delivery.id returning * into v_delivery;
      exception when unique_violation then
        -- Rider was claimed concurrently by another order. Leave this job available.
        null;
      end;
    end if;
  end if;
  return jsonb_build_object('delivery',to_jsonb(v_delivery),'rider_found',v_delivery.rider_id is not null,'reused',v_reused,
    'timeout_seconds',case when v_delivery.status='pending_dispatch' and v_delivery.rider_id is not null then 30 else null end);
end; $$;
revoke all on function public.dispatch_seller_delivery(uuid,uuid) from public,anon;
grant execute on function public.dispatch_seller_delivery(uuid,uuid) to authenticated;

-- Atomic pickup/handover, order state, and earning. Retry of a committed action is safe.
create or replace function public.complete_rider_step(p_delivery_id uuid,p_status text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_delivery public.deliveries%rowtype; v_order public.orders%rowtype;
begin
  select * into v_delivery from public.deliveries where id=p_delivery_id for update;
  if not found or v_delivery.rider_id is distinct from auth.uid() then raise exception 'Forbidden delivery' using errcode='42501'; end if;
  if not exists(select 1 from public.rider_profiles where id=auth.uid() and is_verified and account_status='active') then raise exception 'Inactive rider' using errcode='42501'; end if;
  if p_status is null or p_status not in ('picked_up','delivered') then raise exception 'Invalid status' using errcode='P0001'; end if;
  if v_delivery.status::text=p_status then return jsonb_build_object('success',true,'replayed',true); end if;
  select * into v_order from public.orders where id=v_delivery.order_id for update;
  if p_status='picked_up' and v_delivery.status='accepted' and v_order.status in ('packed','out_for_delivery') then
    update public.deliveries set status='picked_up',picked_up_at=now(),updated_at=now() where id=p_delivery_id;
    if v_order.status='packed' then update public.orders set status='out_for_delivery',updated_at=now() where id=v_order.id; end if;
  elsif p_status='delivered' and v_delivery.status='picked_up' and v_order.status='out_for_delivery' then
    update public.deliveries set status='delivered',delivered_at=now(),updated_at=now() where id=p_delivery_id;
    insert into public.rider_transactions(rider_id,type,amount,description,delivery_id)
    values(auth.uid(),'earning',v_delivery.delivery_fee,'Delivery completed',p_delivery_id)
    on conflict(delivery_id) where delivery_id is not null and type='earning' do nothing;
    update public.orders set status='delivered',updated_at=now() where id=v_order.id;
  else raise exception 'Invalid delivery or order transition' using errcode='P0001';
  end if;
  return jsonb_build_object('success',true);
end; $$;
revoke all on function public.complete_rider_step(uuid,text) from public,anon;
grant execute on function public.complete_rider_step(uuid,text) to authenticated;

alter table public.rider_withdrawals add column if not exists request_id uuid;
create unique index if not exists rider_withdrawal_request_unique
on public.rider_withdrawals(rider_id,request_id) where request_id is not null;

-- Reserve the payout and create its request in one transaction, serializing concurrent requests.
create or replace function public.request_rider_withdrawal(p_amount integer,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_rider public.rider_profiles%rowtype; v_balance integer; v_existing_amount integer;
begin
  select * into v_rider from public.rider_profiles where id=auth.uid() for update;
  if not found or not v_rider.is_verified or v_rider.account_status<>'active' then raise exception 'Inactive rider' using errcode='42501'; end if;
  if p_request_id is null or p_amount is null then raise exception 'Invalid withdrawal request' using errcode='P0001'; end if;
  select amount into v_existing_amount from public.rider_withdrawals where rider_id=auth.uid() and request_id=p_request_id;
  if found then
    if v_existing_amount is distinct from p_amount then raise exception 'Request amount changed' using errcode='P0001'; end if;
    return jsonb_build_object('success',true,'balance',v_rider.wallet_balance,'replayed',true);
  end if;
  if p_amount<1000 or p_amount>v_rider.wallet_balance then raise exception 'Insufficient balance or invalid amount' using errcode='P0001'; end if;
  if v_rider.payout_method not in ('mpesa','tigo_pesa','airtel_money','halopesa') or v_rider.payout_account_number !~ '^(\+?255|0)[67][0-9]{8}$' then
    raise exception 'Set a valid mobile money account first' using errcode='P0001';
  end if;
  insert into public.rider_transactions(rider_id,type,amount,description)
  values(auth.uid(),'withdrawal',-p_amount,'Withdrawal request');
  insert into public.rider_withdrawals(rider_id,amount,status,method,account_number,request_id)
  values(auth.uid(),p_amount,'pending',v_rider.payout_method,v_rider.payout_account_number,p_request_id);
  select wallet_balance into v_balance from public.rider_profiles where id=auth.uid();
  return jsonb_build_object('success',true,'balance',v_balance);
end; $$;
revoke all on function public.request_rider_withdrawal(integer,uuid) from public,anon;
grant execute on function public.request_rider_withdrawal(integer,uuid) to authenticated;
notify pgrst, 'reload schema';

-- Only the authenticated application endpoint can request this atomic role transition.
create or replace function public.submit_rider_application(p_user_id uuid,p_application jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id=p_user_id for update;
  if not found or v_profile.role not in ('buyer','rider') then raise exception 'A buyer account is required to apply as a rider' using errcode='42501'; end if;
  if exists(select 1 from public.rider_profiles where id=p_user_id) then raise exception 'An application already exists; check your dashboard' using errcode='P0001'; end if;
  if not exists(select 1 from storage.objects where bucket_id='rider-documents' and name=p_application->>'selfie_url' and split_part(name,'/',1)=p_user_id::text)
    or not exists(select 1 from storage.objects where bucket_id='rider-documents' and name=p_application->>'license_scan_url' and split_part(name,'/',1)=p_user_id::text)
    then raise exception 'Upload both of your documents first' using errcode='P0001'; end if;
  insert into public.rider_profiles(id,national_id,driving_license,motorcycle_registration,selfie_url,license_scan_url,emergency_contact,payout_method,payout_account_number,is_verified,is_online,account_status)
  values(p_user_id,p_application->>'national_id',p_application->>'driving_license',p_application->>'motorcycle_registration',p_application->>'selfie_url',p_application->>'license_scan_url',p_application->>'emergency_contact',p_application->>'payout_method',p_application->>'payout_account_number',false,false,'active');
  update public.profiles set role='rider',full_name=p_application->>'full_name',phone=p_application->>'phone_number',updated_at=now() where id=p_user_id;
  return jsonb_build_object('success',true);
end; $$;
revoke all on function public.submit_rider_application(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.submit_rider_application(uuid,jsonb) to service_role;

-- Recover stale reserved jobs after a rider closes their app. The board only
-- releases actual expired pending reservations, never accepted trips.
create or replace function public.release_expired_rider_offers()
returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.rider_profiles where id=auth.uid() and is_verified and account_status='active') then
    return;
  end if;
  update public.deliveries set exclusion_list=array_append(coalesce(exclusion_list,'{}'::uuid[]),rider_id),
    rider_id=null,timeout_expires_at=null,distance_meters=null,updated_at=now()
    where status='pending_dispatch' and rider_id is not null and timeout_expires_at<=now();
end; $$;
revoke all on function public.release_expired_rider_offers() from public,anon;
grant execute on function public.release_expired_rider_offers() to authenticated;
notify pgrst, 'reload schema';

create or replace function public.get_rider_metrics(p_rider_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_result jsonb;
begin
  if auth.uid() is distinct from p_rider_id and not public.is_admin() and current_setting('role',true)<>'service_role' then
    raise exception 'Forbidden metrics' using errcode='42501';
  end if;
  select jsonb_build_object(
    'todayEarnings', coalesce((select sum(d.delivery_fee) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'
          and d.delivered_at >= date_trunc('day', now())), 0),
    'weekEarnings', coalesce((select sum(d.delivery_fee) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'
          and d.delivered_at >= now() - interval '7 days'), 0),
    'monthEarnings', coalesce((select sum(d.delivery_fee) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'
          and d.delivered_at >= now() - interval '30 days'), 0),
    'completedToday', coalesce((select count(*) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'
          and d.delivered_at >= date_trunc('day', now())), 0),
    'completedWeek', coalesce((select count(*) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'
          and d.delivered_at >= now() - interval '7 days'), 0),
    'avgRating', coalesce((select rp.rating_average from rider_profiles rp
        where rp.id = p_rider_id), 0),
    'ratingCount', coalesce((select count(*) from rider_reviews rr
        where rr.rider_id = p_rider_id), 0),
    'totalDeliveries', coalesce((select rp.total_deliveries from rider_profiles rp
        where rp.id = p_rider_id), 0),
    'walletBalance', coalesce((select rp.wallet_balance from rider_profiles rp
        where rp.id = p_rider_id), 0),
    'totalEarnings', coalesce((select sum(d.delivery_fee) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'), 0),
    'pendingPayout', coalesce((select sum(d.delivery_fee) from deliveries d
        where d.rider_id = p_rider_id and d.status::text = 'delivered'), 0)
  ) into v_result;

  if v_result is null then
    return jsonb_build_object(
      'todayEarnings', 0, 'weekEarnings', 0, 'monthEarnings', 0,
      'completedToday', 0, 'completedWeek', 0, 'avgRating', 0,
      'ratingCount', 0, 'totalDeliveries', 0, 'walletBalance', 0,
      'totalEarnings', 0, 'pendingPayout', 0
    );
  end if;

  return v_result;
end;
$function$;

revoke all on function public.get_rider_metrics(uuid) from public,anon;
grant execute on function public.get_rider_metrics(uuid) to authenticated,service_role;

-- Buyer tracking and administrator dispatch views must not disclose arbitrary
-- customer routes or rider GPS coordinates to unrelated authenticated users.
create or replace function public.get_active_delivery_for_order(p_order_id uuid)
returns table(delivery_id uuid,status delivery_status,rider_id uuid,pickup_lat double precision,pickup_lng double precision,
  delivery_lat double precision,delivery_lng double precision,pickup_address text,delivery_address text)
language sql stable security definer set search_path=public as $$
  select d.id,d.status,d.rider_id,st_y(d.pickup_location::geometry),st_x(d.pickup_location::geometry),
    case when d.delivery_location is not null then st_y(d.delivery_location::geometry) end,
    case when d.delivery_location is not null then st_x(d.delivery_location::geometry) end,d.pickup_address,d.delivery_address
  from public.deliveries d join public.orders o on o.id=d.order_id
  where d.order_id=p_order_id and d.status in ('accepted','picked_up')
    and (o.buyer_id=auth.uid() or d.rider_id=auth.uid() or public.is_admin() or exists(select 1 from public.sellers s where s.id=d.seller_id and s.user_id=auth.uid()))
  order by d.updated_at desc limit 1;
$$;
revoke all on function public.get_active_delivery_for_order(uuid) from public,anon;
grant execute on function public.get_active_delivery_for_order(uuid) to authenticated;

create or replace function public.list_online_riders()
returns table(rider_id uuid,full_name text,lat double precision,lng double precision,is_verified boolean,rating_average numeric,total_deliveries integer,active_delivery_id uuid,active_delivery_status delivery_status)
language sql stable security definer set search_path=public as $$
  select rp.id,p.full_name,st_y(rp.current_location::geometry),st_x(rp.current_location::geometry),rp.is_verified,rp.rating_average,rp.total_deliveries,d.id,d.status
  from public.rider_profiles rp join public.profiles p on p.id=rp.id left join public.deliveries d on d.rider_id=rp.id and d.status in ('pending_dispatch','accepted','picked_up')
  where public.is_admin() and rp.is_online and rp.is_verified and rp.account_status='active'
    and rp.current_location is not null and rp.location_updated_at>=now()-interval '2 minutes';
$$;
revoke all on function public.list_online_riders() from public,anon;
grant execute on function public.list_online_riders() to authenticated;

create or replace function public.find_nearest_available_rider(pickup_geo geography,exclusion_list uuid[] default '{}'::uuid[])
returns table(rider_id uuid,distance_meters double precision)
language sql stable security definer set search_path=public as $$
 select rp.id,st_distance(rp.current_location,pickup_geo)
 from public.rider_profiles rp
 where rp.is_online and rp.is_verified and rp.account_status='active' and rp.current_location is not null
   and rp.location_updated_at>=now()-interval '2 minutes'
   and not (rp.id=any(coalesce(exclusion_list,'{}'::uuid[])))
   and not exists(select 1 from public.deliveries d where d.rider_id=rp.id and d.status in ('pending_dispatch','accepted','picked_up'))
 order by st_distance(rp.current_location,pickup_geo) limit 1;
$$;
-- The seller dispatch RPC calls this as its trusted owner. Public callers have
-- no need to probe arbitrary coordinates and infer a driver's live location.
revoke all on function public.find_nearest_available_rider(geography,uuid[]) from public,anon,authenticated;
grant execute on function public.find_nearest_available_rider(geography,uuid[]) to service_role;

create or replace function public.cancel_delivery_on_order_end()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status in ('cancelled','refunded') and old.status is distinct from new.status then
   update public.deliveries set status='cancelled',timeout_expires_at=null,updated_at=now()
   where order_id=new.id and status in ('pending_dispatch','accepted','picked_up');
 end if;
 return new;
end; $$;
drop trigger if exists cancel_delivery_on_order_end on public.orders;
create trigger cancel_delivery_on_order_end after update of status on public.orders for each row execute function public.cancel_delivery_on_order_end();

notify pgrst, 'reload schema';
