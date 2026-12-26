-- Exact GPS is optional, explicitly supplied for this order, and stays in
-- the buyer/seller/assigned-rider order access boundary.
alter table public.orders add column if not exists delivery_latitude double precision,
 add column if not exists delivery_longitude double precision;
alter table public.orders add constraint order_delivery_pin_pair check (
 (delivery_latitude is null and delivery_longitude is null) or
 (delivery_latitude is not null and delivery_longitude is not null and delivery_latitude between -90 and 90 and delivery_longitude between -180 and 180)
);
alter table public.checkout_requests add column if not exists pin_signature text;

create or replace function public.create_order_with_pin(
 p_checkout_id uuid,p_expected_total integer,p_items jsonb,p_delivery_zone text,p_delivery_address text,p_delivery_name text,p_delivery_phone text,p_payment_method text,p_notes text default null,p_delivery_latitude double precision default null,p_delivery_longitude double precision default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_order jsonb; v_previous text; v_signature text; v_prior_order uuid;
begin
  if (p_delivery_latitude is null)<>(p_delivery_longitude is null) or
    (p_delivery_latitude is not null and not(p_delivery_latitude between -90 and 90 and p_delivery_longitude between -180 and 180)) then
      raise exception 'INVALID_DELIVERY_PIN';
  end if;
  select order_id into v_prior_order from public.checkout_requests where buyer_id=auth.uid() and checkout_id=p_checkout_id;
  v_signature:=md5(jsonb_build_array(p_delivery_latitude,p_delivery_longitude)::text);
  v_order:=public.create_order_checked(p_checkout_id,p_expected_total,p_items,p_delivery_zone,p_delivery_address,p_delivery_name,p_delivery_phone,p_payment_method,p_notes);
  select pin_signature into v_previous from public.checkout_requests where buyer_id=auth.uid() and checkout_id=p_checkout_id for update;
  if not found then raise exception 'INVALID_CHECKOUT'; end if;
  if v_previous is not null and v_previous<>v_signature then raise exception 'CHECKOUT_PIN_MISMATCH'; end if;
  if v_previous is null then
    if v_prior_order is not null and p_delivery_latitude is not null then raise exception 'CHECKOUT_PIN_MISMATCH'; end if;
    update public.checkout_requests set pin_signature=v_signature where buyer_id=auth.uid() and checkout_id=p_checkout_id;
    update public.orders o set delivery_latitude=p_delivery_latitude,delivery_longitude=p_delivery_longitude where o.id=(v_order->>'id')::uuid and o.buyer_id=auth.uid() returning to_jsonb(o) into v_order;
  end if;
  return v_order;
end;$$;
revoke all on function public.create_order_with_pin(uuid,integer,jsonb,text,text,text,text,text,text,double precision,double precision) from public,anon;
grant execute on function public.create_order_with_pin(uuid,integer,jsonb,text,text,text,text,text,text,double precision,double precision) to authenticated;


create or replace function public.dispatch_seller_delivery(p_order_id uuid,p_seller_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype; v_seller public.sellers%rowtype; v_delivery public.deliveries%rowtype;
  v_pickup geography; v_dropoff geography; v_match record; v_reused boolean:=false;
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
  if v_order.delivery_latitude is not null and v_order.delivery_longitude is not null then
    v_dropoff:=st_setsrid(st_makepoint(v_order.delivery_longitude,v_order.delivery_latitude),4326)::geography;
  end if;
  select * into v_delivery from public.deliveries where order_id=p_order_id and status in ('pending_dispatch','accepted','picked_up') for update;
  if found then
    v_reused:=true;
    if v_delivery.status='pending_dispatch' and v_delivery.rider_id is not null and v_delivery.timeout_expires_at<=now() then
      update public.deliveries set rider_id=null,timeout_expires_at=null,updated_at=now() where id=v_delivery.id returning * into v_delivery;
    end if;
  else
    insert into public.deliveries(order_id,seller_id,status,pickup_location,pickup_address,delivery_address,delivery_location,delivery_fee)
    values(p_order_id,p_seller_id,'pending_dispatch',v_pickup,coalesce(nullif(v_seller.location_label,''),nullif(v_seller.location_area,''),v_seller.store_name),
           v_order.delivery_address,v_dropoff,v_order.delivery_fee) returning * into v_delivery;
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
notify pgrst,'reload schema';
