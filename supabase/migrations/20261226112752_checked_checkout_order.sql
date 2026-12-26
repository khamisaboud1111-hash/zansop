-- Additive: one private saved delivery destination per buyer, plus idempotent checkout.
create table if not exists public.customer_delivery_details (
  buyer_id uuid primary key references auth.users(id) on delete cascade,
  delivery_name text not null check(char_length(delivery_name) between 2 and 100),
  delivery_phone text not null check(delivery_phone ~ '^(\+?255|0)[67][0-9]{8}$'),
  delivery_zone public.delivery_zone not null,
  delivery_address text not null check(char_length(delivery_address) between 5 and 500),
  notes text not null default '' check(char_length(notes)<=500),
  updated_at timestamptz not null default now()
);
alter table public.customer_delivery_details enable row level security;
revoke all on public.customer_delivery_details from anon, public;
grant select, insert, update on public.customer_delivery_details to authenticated;
create policy customer_delivery_details_read_own on public.customer_delivery_details for select to authenticated using ((select auth.uid())=buyer_id);
create policy customer_delivery_details_insert_own on public.customer_delivery_details for insert to authenticated with check ((select auth.uid())=buyer_id);
create policy customer_delivery_details_update_own on public.customer_delivery_details for update to authenticated using ((select auth.uid())=buyer_id) with check ((select auth.uid())=buyer_id);

create table if not exists public.checkout_requests (
 buyer_id uuid not null references auth.users(id) on delete cascade,
 checkout_id uuid not null,
 request_hash text not null,
 order_id uuid unique references public.orders(id) on delete cascade,
 created_at timestamptz default now() not null,
 primary key(buyer_id,checkout_id)
);
alter table public.checkout_requests enable row level security;
revoke all on public.checkout_requests from public,anon,authenticated;

create or replace function public.create_order_checked(
 p_checkout_id uuid,p_expected_total integer,p_items jsonb,p_delivery_zone text,p_delivery_address text,p_delivery_name text,p_delivery_phone text,p_payment_method text,p_notes text default null
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_buyer uuid := auth.uid(); v_existing public.checkout_requests%rowtype; v_hash text; v_order jsonb;
begin
 if v_buyer is null or p_checkout_id is null or p_expected_total is null or p_expected_total<=0 then raise exception 'INVALID_CHECKOUT'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>100 then raise exception 'INVALID_CART'; end if;
 if p_payment_method is null or p_delivery_name is null or p_delivery_address is null or p_delivery_phone is null or p_payment_method not in ('cod','mpesa','tigopesa','airtelmoney','halopesa') or char_length(p_delivery_name) not between 2 and 100 or char_length(p_delivery_address) not between 5 and 500 or p_delivery_phone !~ '^(\+?255|0)[67][0-9]{8}$' or char_length(coalesce(p_notes,''))>500 then raise exception 'INVALID_DELIVERY'; end if;
 v_hash:=pg_catalog.md5(jsonb_build_array(p_checkout_id,p_expected_total,p_items,p_delivery_zone,p_delivery_address,p_delivery_name,p_delivery_phone,p_payment_method,p_notes)::text);
 insert into public.checkout_requests(buyer_id,checkout_id,request_hash) values(v_buyer,p_checkout_id,v_hash) on conflict(buyer_id,checkout_id) do nothing;
 select * into v_existing from public.checkout_requests where buyer_id=v_buyer and checkout_id=p_checkout_id for update;
 if v_existing.request_hash<>v_hash then raise exception 'CHECKOUT_REQUEST_MISMATCH'; end if;
 if v_existing.order_id is not null then
  select to_jsonb(o) into v_order from public.orders o where o.id=v_existing.order_id and o.buyer_id=v_buyer;
  if v_order is null then raise exception 'ORDER_NOT_FOUND'; end if;
  return v_order;
 end if;
 v_order:=public.create_order(v_buyer,p_items,p_delivery_zone,p_delivery_address,p_delivery_name,p_delivery_phone,p_payment_method,null,p_notes);
 -- A mismatch raises, rolling back the underlying order, inventory and notifications.
 if coalesce((v_order->>'total_amount')::integer,-1)<>p_expected_total then raise exception 'CHECKOUT_TOTAL_CHANGED'; end if;
 update public.checkout_requests set order_id=(v_order->>'id')::uuid where buyer_id=v_buyer and checkout_id=p_checkout_id;
 return v_order;
end;
$$;
revoke all on function public.create_order_checked(uuid,integer,jsonb,text,text,text,text,text,text) from public,anon;
grant execute on function public.create_order_checked(uuid,integer,jsonb,text,text,text,text,text,text) to authenticated;
notify pgrst,'reload schema';
