-- All line items are created by the checked security-definer transaction.
-- A buyer must not append an arbitrary item/price to an existing order.
drop policy if exists "Order items insert on order create" on public.order_items;

-- Sellers may acknowledge/pack orders, not change checkout amounts, payment
-- settlement, identity, or mark a rider step. Trusted payment/dispatch code
-- uses a distinct database role or definer function.
create or replace function public.guard_seller_order_fields()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if (to_jsonb(new)-'status'-'updated_at') is distinct from (to_jsonb(old)-'status'-'updated_at') then
      raise exception 'Order payment, price and recipient details cannot be edited' using errcode='42501';
    end if;
    if new.status is distinct from old.status then
      if new.status not in ('confirmed','packed','cancelled') then
        raise exception 'The delivery driver must update the delivery status' using errcode='42501';
      end if;
      if new.status='cancelled' and (old.status not in ('pending','confirmed','packed') or
          (coalesce(old.payment_confirmed,false) and old.payment_method::text not in ('cod','cash_on_delivery')) or
          exists(select 1 from public.deliveries d where d.order_id=old.id and d.status in ('pending_dispatch','accepted','picked_up','delivered'))) then
        raise exception 'Contact support to cancel a paid or dispatched order' using errcode='P0001';
      end if;
    end if;
  end if;
  return new;
end;$$;
drop trigger if exists guard_seller_order_fields on public.orders;
create trigger guard_seller_order_fields before update on public.orders
  for each row execute function public.guard_seller_order_fields();
revoke execute on function public.guard_seller_order_fields() from public,anon,authenticated;

-- Keep a note in tracking tied to an actual order status. Buyers cannot
-- create misleading status history by calling the public data API.
drop policy if exists "Order parties can add tracking" on public.order_tracking;
create policy "Order sellers can record current status" on public.order_tracking for insert to authenticated
  with check (created_by=(select auth.uid()) and (public.is_admin() or
  (order_id in (select public.my_seller_order_ids()) and exists(
    select 1 from public.orders o where o.id=order_id and o.status=order_tracking.status))));
notify pgrst,'reload schema';
