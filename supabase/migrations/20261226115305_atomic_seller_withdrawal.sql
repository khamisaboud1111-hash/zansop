-- Reserve a seller payout atomically and prevent repeated requests from
-- reserving the same balance twice. Existing ledger/history is preserved.
alter table public.seller_withdrawals add column if not exists request_id uuid;
create unique index if not exists seller_withdrawals_request_uidx
  on public.seller_withdrawals(seller_id, request_id) where request_id is not null;

-- The client can read its own requests, not create/approve/delete them
-- outside the controlled transaction. Administrator policy remains intact.
drop policy if exists "Sellers manage own withdrawals" on public.seller_withdrawals;
drop policy if exists "Sellers read own withdrawals" on public.seller_withdrawals;
create policy "Sellers read own withdrawals" on public.seller_withdrawals
  for select to authenticated
  using (exists (select 1 from public.sellers s where s.id = seller_id and s.user_id = auth.uid()));

create or replace function public.request_seller_withdrawal(
  p_amount integer, p_account_number text, p_method text, p_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seller public.sellers%rowtype;
  v_previous public.seller_withdrawals%rowtype;
  v_id uuid;
  v_normalized text := pg_catalog.regexp_replace(pg_catalog.btrim(p_account_number), '[[:space:]-]', '', 'g');
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 or p_request_id is null
      or p_method is distinct from 'mpesa'
      or v_normalized is null or v_normalized !~ '^\+?[0-9]{6,15}$' then
    raise exception 'Invalid withdrawal request' using errcode = '22023';
  end if;

  -- Lock the seller row before comparing balance. The ledger's existing
  -- trigger recalculates wallet_balance inside this same transaction.
  select * into v_seller from public.sellers
    where user_id = auth.uid() and status = 'approved'
    for update;
  if not found then
    raise exception 'Approved seller not found' using errcode = '42501';
  end if;

  select * into v_previous from public.seller_withdrawals
    where seller_id = v_seller.id and request_id = p_request_id;
  if found then
    if v_previous.amount <> p_amount
        or v_previous.account_number <> v_normalized
        or v_previous.method <> p_method then
      raise exception 'Withdrawal request has changed' using errcode = '22023';
    end if;
    return v_previous.id;
  end if;

  if p_amount > v_seller.wallet_balance then
    raise exception 'Insufficient wallet balance' using errcode = '22023';
  end if;

  insert into public.seller_withdrawals(seller_id, amount, method, account_number, request_id)
    values(v_seller.id, p_amount, p_method, v_normalized, p_request_id)
    returning id into v_id;

  insert into public.seller_wallet_transactions(seller_id, type, amount, description)
    values(v_seller.id, 'withdrawal', -p_amount, 'Withdrawal to ' || p_method || ' ' || v_normalized);

  return v_id;
end;
$$;
revoke all on function public.request_seller_withdrawal(integer,text,text,uuid) from public, anon;
grant execute on function public.request_seller_withdrawal(integer,text,text,uuid) to authenticated;
notify pgrst, 'reload schema';
