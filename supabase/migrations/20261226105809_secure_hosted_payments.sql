-- Additive hosted payment ledger. Apply to a disposable staging database first.
-- Server-generated references, exact amounts, and a single active attempt per order.
create table if not exists public.hosted_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  tx_ref text not null unique,
  amount integer not null check (amount > 0),
  currency text not null default 'TZS' check (currency = 'TZS'),
  state text not null default 'creating' check (state in ('creating','ready','paid','failed')),
  payment_link text,
  provider_transaction_id text unique,
  created_at timestamptz not null default now()
);
create unique index if not exists hosted_payment_single_active_order on public.hosted_payment_attempts(order_id) where state in ('creating','ready','paid');
alter table public.hosted_payment_attempts enable row level security;
revoke all on public.hosted_payment_attempts from anon, authenticated;
grant select, insert, update on public.hosted_payment_attempts to service_role;

create or replace function public.confirm_hosted_payment(p_tx_ref text,p_transaction_id text,p_amount integer,p_currency text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare a public.hosted_payment_attempts%rowtype; o public.orders%rowtype;
begin
  select * into a from public.hosted_payment_attempts where tx_ref=p_tx_ref for update;
  if not found or p_currency <> 'TZS' or p_amount <> a.amount or p_transaction_id is null or length(p_transaction_id)=0 then return jsonb_build_object('success',false); end if;
  select * into o from public.orders where id=a.order_id for update;
  if not found or o.total_amount<>a.amount or o.payment_method='cod' or o.status in ('cancelled','refunded') then return jsonb_build_object('success',false); end if;
  if o.payment_confirmed then return jsonb_build_object('success',a.state='paid' and a.provider_transaction_id=p_transaction_id,'already_processed',true); end if;
  if a.state <> 'ready' then return jsonb_build_object('success',false); end if;
  update public.hosted_payment_attempts set state='paid',provider_transaction_id=p_transaction_id where id=a.id;
  update public.orders set payment_confirmed=true,payment_reference=p_tx_ref,payment_provider_reference=p_transaction_id,paid_at=now(),updated_at=now(),status=case when status='pending' then 'confirmed'::public.order_status else status end where id=o.id;
  return jsonb_build_object('success',true,'order_id',o.id);
end; $$;
revoke all on function public.confirm_hosted_payment(text,text,integer,text) from public, anon, authenticated;
grant execute on function public.confirm_hosted_payment(text,text,integer,text) to service_role;
notify pgrst, 'reload schema';
