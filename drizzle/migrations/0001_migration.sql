
create policy "Members view group images" on storage.objects for select to authenticated
using (bucket_id = 'community-images' and public.is_group_member(((storage.foldername(name))[1])::uuid, auth.uid()));
create policy "Members upload own group images" on storage.objects for insert to authenticated
with check (bucket_id = 'community-images' and (storage.foldername(name))[2] = auth.uid()::text and public.is_group_member(((storage.foldername(name))[1])::uuid, auth.uid()));
create policy "Uploaders or admins delete group images" on storage.objects for delete to authenticated
using (bucket_id = 'community-images' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_group_admin(((storage.foldername(name))[1])::uuid, auth.uid())));

-- Account type is chosen at registration and cannot be self-changed afterwards
create or replace function public.protect_account_type()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.account_type <> old.account_type and auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Account type cannot be changed';
  end if;
  return new;
end $$;
create trigger before_profile_update before update on public.profiles for each row execute function public.protect_account_type();

-- Messages may only reference images inside their own group folder by their sender
create or replace function public.check_message_image()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.image_path is not null and new.image_path not like (new.group_id::text || '/' || new.sender_id::text || '/%') then
    raise exception 'Invalid image path';
  end if;
  return new;
end $$;
create trigger before_message_insert before insert on public.messages for each row execute function public.check_message_image();

-- Usernames availability check without exposing other data
create or replace function public.username_available(_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(_username))
$$;
grant execute on function public.username_available(text) to anon, authenticated;
