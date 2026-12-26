-- Private conversations: never accept an arbitrary user's identity as authority.
-- The inbox returns counterpart display names only to actual participants.
create or replace function public.is_chat_participant(p_room_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists (
   select 1 from public.chat_rooms r where r.id=p_room_id and (
    (r.participant_type='buyer_seller' and (r.buyer_id=auth.uid() or exists(select 1 from public.sellers s where s.id=r.seller_id and s.user_id=auth.uid())))
    or (r.participant_type='buyer_rider' and (r.buyer_id=auth.uid() or r.rider_id=auth.uid()))
    or (r.participant_type='seller_rider' and (r.rider_id=auth.uid() or exists(select 1 from public.sellers s where s.id=r.seller_id and s.user_id=auth.uid())))
   )
 );
$$;
revoke all on function public.is_chat_participant(uuid) from public,anon;
grant execute on function public.is_chat_participant(uuid) to authenticated;

-- Route mutations through checked RPCs. Keep SELECT for real-time messages.
drop policy if exists "Buyers can create buyer-rider chat rooms" on public.chat_rooms;
drop policy if exists "Buyers can create buyer-seller chat rooms" on public.chat_rooms;
drop policy if exists "Riders can create buyer-rider chat rooms" on public.chat_rooms;
drop policy if exists "Riders can create seller-rider chat rooms" on public.chat_rooms;
drop policy if exists "Sellers can create seller-rider chat rooms" on public.chat_rooms;
drop policy if exists "chat_rooms_create" on public.chat_rooms;
drop policy if exists "Participants can view their chat rooms" on public.chat_rooms;
drop policy if exists "chat_rooms_participants" on public.chat_rooms;
create policy "Chat participants can read rooms" on public.chat_rooms for select to authenticated
 using (public.is_chat_participant(id));

drop policy if exists "Participants can send messages" on public.messages;
drop policy if exists "Participants can view messages" on public.messages;
drop policy if exists "Recipient can mark as read" on public.messages;
drop policy if exists "Senders can update own messages" on public.messages;
drop policy if exists "messages_participants_insert" on public.messages;
drop policy if exists "messages_participants_select" on public.messages;
create policy "Chat participants can read messages" on public.messages for select to authenticated
 using (public.is_chat_participant(room_id));

-- Serialize room creation, including generic rooms with NULL product IDs.
-- The old all-column UNIQUE constraint did not prevent NULL-key duplicates.
create or replace function public.create_buyer_seller_room(p_buyer_id uuid,p_seller_id uuid,p_product_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_seller_user uuid; v_seller_status text;
begin
  select user_id,status::text into v_seller_user,v_seller_status from public.sellers where id=p_seller_id;
  if auth.uid() is null or p_buyer_id is null or v_seller_user is null or (auth.uid()<>p_buyer_id and auth.uid()<>v_seller_user) or p_buyer_id=v_seller_user then
    raise exception 'Access denied to conversation' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buyer_seller:'||p_buyer_id::text||':'||p_seller_id::text||':'||coalesce(p_product_id::text,'none'),0));
  select id into v_id from public.chat_rooms where participant_type='buyer_seller' and buyer_id=p_buyer_id and seller_id=p_seller_id and product_id is not distinct from p_product_id order by last_message_at desc,id limit 1;
  if v_id is not null then return v_id; end if;
  if v_seller_status<>'approved' then raise exception 'Store unavailable' using errcode='42501'; end if;
  if p_product_id is not null and not exists(select 1 from public.products where id=p_product_id and seller_id=p_seller_id and status='active') then
    raise exception 'Product unavailable' using errcode='42501';
  end if;
  if auth.uid()=v_seller_user and not exists(select 1 from public.orders o join public.order_items i on i.order_id=o.id where o.buyer_id=p_buyer_id and i.seller_id=p_seller_id) then
    raise exception 'The buyer must start the conversation' using errcode='42501';
  end if;
  insert into public.chat_rooms(buyer_id,seller_id,product_id,participant_type) values(p_buyer_id,p_seller_id,p_product_id,'buyer_seller') returning id into v_id;
  return v_id;
end;$$;

create or replace function public.create_buyer_rider_room(p_buyer_id uuid,p_rider_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if auth.uid() is null or p_buyer_id is null or p_rider_id is null or p_buyer_id=p_rider_id or (auth.uid()<>p_buyer_id and auth.uid()<>p_rider_id) then
    raise exception 'Access denied to conversation' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buyer_rider:'||p_buyer_id::text||':'||p_rider_id::text,0));
  select id into v_id from public.chat_rooms where participant_type='buyer_rider' and buyer_id=p_buyer_id and rider_id=p_rider_id order by last_message_at desc,id limit 1;
  if v_id is not null then return v_id; end if;
  if not exists(select 1 from public.orders o join public.deliveries d on d.order_id=o.id where o.buyer_id=p_buyer_id and d.rider_id=p_rider_id and d.status in ('accepted','picked_up','delivered')) then
    raise exception 'No delivery connects these participants' using errcode='42501';
  end if;
  insert into public.chat_rooms(buyer_id,rider_id,participant_type) values(p_buyer_id,p_rider_id,'buyer_rider') returning id into v_id;
  return v_id;
end;$$;

create or replace function public.create_seller_rider_room(p_seller_id uuid,p_rider_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_seller_user uuid;
begin
  select user_id into v_seller_user from public.sellers where id=p_seller_id;
  if auth.uid() is null or v_seller_user is null or p_rider_id is null or p_rider_id=v_seller_user or (auth.uid()<>v_seller_user and auth.uid()<>p_rider_id) then
    raise exception 'Access denied to conversation' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('seller_rider:'||p_seller_id::text||':'||p_rider_id::text,0));
  select id into v_id from public.chat_rooms where participant_type='seller_rider' and seller_id=p_seller_id and rider_id=p_rider_id order by last_message_at desc,id limit 1;
  if v_id is not null then return v_id; end if;
  if not exists(select 1 from public.deliveries d where d.seller_id=p_seller_id and d.rider_id=p_rider_id and d.status in ('accepted','picked_up','delivered')) then
    raise exception 'No delivery connects these participants' using errcode='42501';
  end if;
  insert into public.chat_rooms(seller_id,rider_id,participant_type) values(p_seller_id,p_rider_id,'seller_rider') returning id into v_id;
  return v_id;
end;$$;

create or replace function public.get_chat_rooms(p_user_id uuid default auth.uid())
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_result jsonb;
begin
  if auth.uid() is null or p_user_id is distinct from auth.uid() then
    raise exception 'Access denied to inbox' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',r.id,'participant_type',r.participant_type,'buyer_id',r.buyer_id,'seller_id',r.seller_id,'rider_id',r.rider_id,
    'product_id',r.product_id,'product_name',p.name,'product_image',pi.url,
    'seller_name',s.store_name,'seller_slug',s.store_slug,'seller_logo',s.logo_url,'rider_name',rp.full_name,'rider_avatar',rp.avatar_url,
    'buyer_name',bp.full_name,'buyer_avatar',bp.avatar_url,
    'last_message_at',r.last_message_at,'last_message',last_msg.body,'last_message_type',last_msg.message_type,
    'unread_count',(select count(*) from public.messages m where m.room_id=r.id and m.sender_id<>auth.uid() and m.read_at is null)
  ) order by r.last_message_at desc,r.id),'[]'::jsonb) into v_result
  from public.chat_rooms r
  left join public.sellers s on s.id=r.seller_id
  left join public.products p on p.id=r.product_id
  left join lateral (select url from public.product_images where product_id=p.id order by is_primary desc,sort_order,id limit 1) pi on true
  left join public.profiles rp on rp.id=r.rider_id
  left join public.profiles bp on bp.id=r.buyer_id
  left join lateral (select body,message_type from public.messages where room_id=r.id order by created_at desc,id desc limit 1) last_msg on true
  where public.is_chat_participant(r.id);
  return v_result;
end;$$;

create or replace function public.get_messages(p_room_id uuid,p_limit integer default 50,p_before timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_result jsonb;
begin
  if not public.is_chat_participant(p_room_id) then raise exception 'Access denied to chat room' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'room_id',m.room_id,'sender_id',m.sender_id,'sender_name',p.full_name,'sender_avatar',p.avatar_url,
    'body',m.body,'message_type',m.message_type,'attachment_url',m.attachment_url,'read_at',m.read_at,
    'created_at',m.created_at,'is_own',m.sender_id=auth.uid()
  ) order by m.created_at,m.id),'[]'::jsonb) into v_result
  from (select * from public.messages where room_id=p_room_id and (p_before is null or created_at<p_before) order by created_at desc,id desc limit greatest(1,least(coalesce(p_limit,50),100))) m
  left join public.profiles p on p.id=m.sender_id;
  return v_result;
end;$$;

-- Stable client key makes a retry after a lost response safe.
alter table public.messages add column if not exists client_id uuid;
create unique index if not exists chat_message_client_key on public.messages(sender_id,client_id) where client_id is not null;
create index if not exists chat_messages_room_recent on public.messages(room_id,created_at desc,id desc);

create or replace function public.send_chat_message(p_room_id uuid,p_body text,p_client_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_message public.messages%rowtype;
begin
  if not public.is_chat_participant(p_room_id) then raise exception 'Access denied to chat room' using errcode='42501'; end if;
  if p_client_id is null or p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then raise exception 'Message must be 1–2000 characters' using errcode='22023'; end if;
  insert into public.messages(room_id,sender_id,body,message_type,client_id) values(p_room_id,auth.uid(),btrim(p_body),'text',p_client_id)
  on conflict(sender_id,client_id) where client_id is not null do nothing returning * into v_message;
  if found then
    update public.chat_rooms set last_message_at=greatest(last_message_at,v_message.created_at) where id=p_room_id;
  else
    select * into v_message from public.messages where sender_id=auth.uid() and client_id=p_client_id;
    if v_message.room_id is distinct from p_room_id or v_message.body is distinct from btrim(p_body) then
      raise exception 'Message retry does not match the original' using errcode='22023';
    end if;
  end if;
  return jsonb_build_object('id',v_message.id,'room_id',v_message.room_id,'sender_id',v_message.sender_id,'body',v_message.body,'message_type',v_message.message_type,'attachment_url',v_message.attachment_url,'read_at',v_message.read_at,'created_at',v_message.created_at,'is_own',true);
end;$$;

-- Backwards compatible text-only entry point, with server-generated key.
create or replace function public.send_message(p_room_id uuid,p_body text,p_message_type text default 'text',p_attachment_url text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_message_type is distinct from 'text' or p_attachment_url is not null then
    raise exception 'Only text messages can be sent at present' using errcode='22023';
  end if;
  return public.send_chat_message(p_room_id,p_body,pg_catalog.gen_random_uuid());
end;$$;

create or replace function public.mark_messages_read(p_room_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
  if not public.is_chat_participant(p_room_id) then raise exception 'Access denied to chat room' using errcode='42501'; end if;
  update public.messages set read_at=now() where room_id=p_room_id and sender_id<>auth.uid() and read_at is null;
  get diagnostics v_count=row_count;
  return jsonb_build_object('marked_read',v_count);
end;$$;

revoke all on function public.create_buyer_seller_room(uuid,uuid,uuid),public.create_buyer_rider_room(uuid,uuid),public.create_seller_rider_room(uuid,uuid),public.get_chat_rooms(uuid),public.get_messages(uuid,integer,timestamptz),public.send_chat_message(uuid,text,uuid),public.send_message(uuid,text,text,text),public.mark_messages_read(uuid) from public,anon;
grant execute on function public.create_buyer_seller_room(uuid,uuid,uuid),public.create_buyer_rider_room(uuid,uuid),public.create_seller_rider_room(uuid,uuid),public.get_chat_rooms(uuid),public.get_messages(uuid,integer,timestamptz),public.send_chat_message(uuid,text,uuid),public.send_message(uuid,text,text,text),public.mark_messages_read(uuid) to authenticated;
notify pgrst,'reload schema';
