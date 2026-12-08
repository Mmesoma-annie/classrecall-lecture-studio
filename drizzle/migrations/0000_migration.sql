
create type public.app_role as enum ('admin', 'moderator');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  account_type text not null default 'student' check (account_type in ('student','lecturer')),
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,30}$'),
  constraint display_name_len check (char_length(display_name) between 1 and 60)
);
create unique index profiles_username_key on public.profiles (username);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Signed-in users can view profiles" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users see own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base text;
  uname text;
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  base := lower(regexp_replace(coalesce(meta->>'username', split_part(new.email, '@', 1), 'user'), '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base) < 3 then base := base || 'user'; end if;
  base := left(base, 24);
  uname := base;
  if exists (select 1 from public.profiles where username = uname) then
    if meta ? 'username' then raise exception 'Username already taken'; end if;
    uname := base || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;
  insert into public.profiles (id, username, display_name, account_type)
  values (
    new.id, uname,
    left(coalesce(nullif(trim(meta->>'display_name'), ''), nullif(trim(meta->>'full_name'), ''), uname), 60),
    case when meta->>'account_type' = 'lecturer' then 'lecturer' else 'student' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 80),
  description text not null default '' check (char_length(description) <= 500),
  kind text not null check (kind in ('course','study','lecturer')),
  course text not null default '' check (char_length(course) <= 80),
  created_by uuid not null,
  created_at timestamptz not null default now()
);
create index groups_created_by_idx on public.groups (created_by);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  image_path text,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  constraint message_not_empty check (char_length(trim(body)) > 0 or image_path is not null)
);
create index messages_group_created_idx on public.messages (group_id, created_at);
create index messages_sender_idx on public.messages (sender_id);

create table public.message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now(),
  unique (message_id, reporter_id)
);
create index message_reports_group_idx on public.message_reports (group_id);
create index message_reports_reporter_idx on public.message_reports (reporter_id);

create or replace function public.is_group_member(_group uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = _group and user_id = _user)
$$;
create or replace function public.is_group_admin(_group uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = _group and user_id = _user and role in ('owner','admin'))
    or public.has_role(_user, 'moderator') or public.has_role(_user, 'admin')
$$;
revoke execute on function public.is_group_member(uuid, uuid) from public, anon;
revoke execute on function public.is_group_admin(uuid, uuid) from public, anon;
grant execute on function public.is_group_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_group_admin(uuid, uuid) to authenticated, service_role;

create or replace function public.add_group_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.group_members (group_id, user_id, role) values (new.id, new.created_by, 'owner');
  return new;
end $$;
create trigger on_group_created after insert on public.groups for each row execute function public.add_group_owner();

-- Lecturer communities are created by lecturers only
create or replace function public.check_group_kind()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'lecturer' and not exists (select 1 from public.profiles where id = new.created_by and account_type = 'lecturer') then
    raise exception 'Only lecturer accounts can create lecturer communities';
  end if;
  return new;
end $$;
create trigger before_group_insert before insert on public.groups for each row execute function public.check_group_kind();

grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update on public.message_reports to authenticated;
grant all on public.groups, public.group_members, public.messages, public.message_reports to service_role;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reports enable row level security;

create policy "Signed-in users can browse groups" on public.groups for select to authenticated using (true);
create policy "Users create groups as themselves" on public.groups for insert to authenticated with check (created_by = auth.uid());
create policy "Group admins update groups" on public.groups for update to authenticated using (public.is_group_admin(id, auth.uid())) with check (public.is_group_admin(id, auth.uid()));
create policy "Group owners delete groups" on public.groups for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Members see membership" on public.group_members for select to authenticated using (user_id = auth.uid() or public.is_group_member(group_id, auth.uid()) or public.is_group_admin(group_id, auth.uid()));
create policy "Users join as members" on public.group_members for insert to authenticated with check (user_id = auth.uid() and role = 'member');
create policy "Admins change roles" on public.group_members for update to authenticated using (public.is_group_admin(group_id, auth.uid()) and role <> 'owner') with check (role in ('admin','member'));
create policy "Leave or remove members" on public.group_members for delete to authenticated using ((user_id = auth.uid() and role <> 'owner') or (public.is_group_admin(group_id, auth.uid()) and role <> 'owner'));

create policy "Members read messages" on public.messages for select to authenticated using (public.is_group_member(group_id, auth.uid()) and (hidden = false or public.is_group_admin(group_id, auth.uid()) or sender_id = auth.uid()));
create policy "Members send as themselves" on public.messages for insert to authenticated with check (sender_id = auth.uid() and hidden = false and public.is_group_member(group_id, auth.uid()));
create policy "Admins moderate messages" on public.messages for update to authenticated using (public.is_group_admin(group_id, auth.uid())) with check (public.is_group_admin(group_id, auth.uid()));
create policy "Senders or admins delete messages" on public.messages for delete to authenticated using (sender_id = auth.uid() or public.is_group_admin(group_id, auth.uid()));

create policy "Members report messages" on public.message_reports for insert to authenticated with check (reporter_id = auth.uid() and status = 'open' and public.is_group_member(group_id, auth.uid()) and exists (select 1 from public.messages m where m.id = message_id and m.group_id = message_reports.group_id));
create policy "Reporters and admins see reports" on public.message_reports for select to authenticated using (reporter_id = auth.uid() or public.is_group_admin(group_id, auth.uid()));
create policy "Admins resolve reports" on public.message_reports for update to authenticated using (public.is_group_admin(group_id, auth.uid())) with check (public.is_group_admin(group_id, auth.uid()));

alter publication supabase_realtime add table public.messages;
