-- Public registration may select a marketplace role, never the admin role.
-- Persist that bounded choice (and phone) when the account is created, including
-- registrations that must confirm email before they can access profile data.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  requested_role public.user_role := 'buyer';
begin
  case new.raw_user_meta_data->>'role'
    when 'seller' then requested_role := 'seller';
    when 'rider' then requested_role := 'rider';
    else requested_role := 'buyer';
  end case;

  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, new.email,
    left(btrim(coalesce(new.raw_user_meta_data->>'full_name', '')), 200),
    case when coalesce(new.raw_user_meta_data->>'phone', '') ~ '^\+?[0-9]{9,15}$'
         then new.raw_user_meta_data->>'phone' else null end,
    requested_role);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- The hosted database already had a self-promotion trigger, but it was missing
-- from the source migrations and silently swallowed attempted changes.
-- Preserve administrator status against self-service role changes while allowing
-- legitimate buyer/seller/rider switching and trusted service-side administration.
create or replace function public.prevent_self_admin_promotion()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if auth.uid() is not null and
     ((new.role = 'admin' and old.role <> 'admin')
       or (old.role = 'admin' and new.role <> 'admin')) then
    raise exception 'Administrator role is not self-service' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_admin_promotion on public.profiles;
create trigger trg_prevent_self_admin_promotion before update of role on public.profiles
for each row execute function public.prevent_self_admin_promotion();
revoke execute on function public.prevent_self_admin_promotion() from public, anon, authenticated;
