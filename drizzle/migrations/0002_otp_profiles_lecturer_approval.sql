alter table public.profiles
  add column if not exists university text,
  add column if not exists department text,
  add column if not exists profile_completed boolean not null default false,
  add column if not exists lecturer_status text not null default 'none' check (lecturer_status in ('none','pending','approved','rejected'));

update public.profiles set profile_completed = true;
update public.profiles set lecturer_status = 'pending' where account_type = 'lecturer';

create or replace function public.protect_account_type()
returns trigger language plpgsql security definer set search_path = public as $$
declare is_admin boolean := auth.uid() is not null and public.has_role(auth.uid(), 'admin');
begin
  if auth.uid() is null or is_admin then return new; end if;
  if old.profile_completed and new.account_type <> old.account_type then
    raise exception 'Account type cannot be changed';
  end if;
  if old.profile_completed and not new.profile_completed then
    raise exception 'Profile cannot be reset';
  end if;
  if new.lecturer_status <> old.lecturer_status then
    if not (new.lecturer_status = 'pending' and new.account_type = 'lecturer' and old.lecturer_status = 'none') then
      raise exception 'Lecturer approval can only be changed by an administrator';
    end if;
  end if;
  if new.account_type = 'student' and new.lecturer_status <> old.lecturer_status then
    raise exception 'Invalid lecturer status';
  end if;
  return new;
end $$;

create or replace function public.check_group_kind()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'lecturer' and not exists (select 1 from public.profiles where id = new.created_by and lecturer_status = 'approved') then
    raise exception 'Only approved lecturer accounts can create lecturer communities';
  end if;
  return new;
end $$;

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users or admins update profiles" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));