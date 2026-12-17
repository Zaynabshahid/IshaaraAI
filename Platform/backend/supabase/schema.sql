-- Ishaara AI: the shared database (Supabase).
-- Run this once in the Supabase dashboard: SQL Editor, New query, paste this file, Run. Running it again is safe.
--
--   profiles         every account: name, email and role (learner or admin). Passwords are kept by Supabase Auth,
--                    never in these tables.
--   videos           the details of the videos uploaded on the admin pages. The files themselves are in Cloudflare R2
--                    (private; the website's server gives signed links to upload and play them, lib/r2.js)
--   lesson_settings  which signed lessons (made by the pipeline, kept on each computer) are hidden or deleted
--
-- Who may do what is decided here (row level security), not in the website:
--   anyone           reads the videos on the site, and lesson_settings
--   a signed-in user reads their own profile
--   an admin         reads every profile; uploads, hides, shows and deletes videos and lessons
--   a manager        everything an admin does, and approves new admins and changes roles (People page)
--
-- The managers (for example Laiba and Zaynab): after signing up on the website, run (with each email):
--   update public.profiles set role = 'manager' where email = 'you@example.com';
-- A manager is made only here, never on the website. Someone who creates an account on the Admin side of the login is
-- a learner who has asked to be an admin (admin_requested): only a manager can approve or decline it on People.

-- ------------------------------------------------------------------ profiles
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null default '',
  email      text not null default '',
  role       text not null default 'learner',
  created_at timestamptz not null default now()
);
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('learner', 'admin', 'manager'));
alter table public.profiles add column if not exists admin_requested boolean not null default false;
alter table public.profiles enable row level security;

-- admins and managers may change the videos and lessons
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'manager'));
$$;
-- only managers may approve admins and change roles
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'manager');
$$;

-- a profile for every new account, with the name given when signing up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, admin_requested)
  values (new.id,
          coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
          coalesce(new.email, ''),
          coalesce((new.raw_user_meta_data ->> 'wants_admin')::boolean, false))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "own profile, or every profile for an admin" on public.profiles;
create policy "own profile, or every profile for an admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
-- nobody updates profiles directly: an admin changes a role with set_role()

create or replace function public.set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'Only a manager can change who is an admin.'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  if new_role not in ('learner', 'admin') then raise exception 'Unknown role.'; end if;
  if exists (select 1 from public.profiles where id = target and role = 'manager') then
    raise exception 'A manager can be changed only in the Supabase SQL Editor.';
  end if;
  update public.profiles set role = new_role, admin_requested = false where id = target;
end $$;

-- an admin declines someone's request to be an admin (they stay a learner)
create or replace function public.decline_admin(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'Only a manager can decline a request.'; end if;
  update public.profiles set admin_requested = false where id = target;
end $$;
revoke all on function public.decline_admin(uuid) from public, anon;
grant execute on function public.decline_admin(uuid) to authenticated;
revoke all on function public.set_role(uuid, text) from public, anon;
grant execute on function public.set_role(uuid, text) to authenticated;

-- ------------------------------------------------------------------ videos
create table if not exists public.videos (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 1 and 140),
  grade            text not null default '',
  subject          text not null default '',
  chapter          text not null default '',
  source_url       text not null default '',
  notes            text not null default '',
  original_name    text not null default '',
  storage_path     text not null unique,                 -- the file in the bucket "videos"
  size             bigint,
  seconds          real,
  playable         boolean not null default false,       -- MP4: can be played in the browser, so can be on the site
  on_site          boolean not null default true,        -- learners see it (an admin can hide it)
  uploaded_by      uuid references auth.users on delete set null default auth.uid(),
  uploaded_by_name text not null default '',
  created_at       timestamptz not null default now()
);
-- the parts of a video, for "Go to a part" on the watch page: [{ "name": "Day and night", "start": 171 }, ...]
alter table public.videos add column if not exists parts jsonb not null default '[]'::jsonb;
alter table public.videos enable row level security;

drop policy if exists "videos on the site, or all for an admin" on public.videos;
create policy "videos on the site, or all for an admin" on public.videos
  for select to anon, authenticated using ((on_site and playable) or public.is_admin());
drop policy if exists "admins add videos" on public.videos;
create policy "admins add videos" on public.videos
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins change videos" on public.videos;
create policy "admins change videos" on public.videos
  for update to authenticated using (public.is_admin()) with check (public.is_admin() and (playable or not on_site));
drop policy if exists "admins delete videos" on public.videos;
create policy "admins delete videos" on public.videos
  for delete to authenticated using (public.is_admin());

-- ------------------------------------------------------------------ the signed lessons
create table if not exists public.lesson_settings (
  folder     text primary key,                           -- for example 01_earth_in_the_solar_system
  hidden     boolean not null default false,
  removed    boolean not null default false,             -- deleted from the website (the files stay on the computers)
  updated_by uuid references auth.users on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.lesson_settings enable row level security;

drop policy if exists "everyone reads lesson settings" on public.lesson_settings;
create policy "everyone reads lesson settings" on public.lesson_settings
  for select to anon, authenticated using (true);
drop policy if exists "admins add lesson settings" on public.lesson_settings;
create policy "admins add lesson settings" on public.lesson_settings
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins change lesson settings" on public.lesson_settings;
create policy "admins change lesson settings" on public.lesson_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete lesson settings" on public.lesson_settings;
create policy "admins delete lesson settings" on public.lesson_settings
  for delete to authenticated using (public.is_admin());

-- ------------------------------------------------------------------ messages from the Contact us page
create table if not exists public.contact_messages (
  id       uuid primary key default gen_random_uuid(),
  name     text not null check (char_length(name) between 1 and 80),
  email    text not null check (char_length(email) between 3 and 120),
  topic    text not null default '' check (char_length(topic) <= 80),
  message  text not null check (char_length(message) between 10 and 1500),
  sent_at  timestamptz not null default now()
);
alter table public.contact_messages enable row level security;

-- anyone may send a message; only admins may read or delete them
drop policy if exists "anyone sends a message" on public.contact_messages;
create policy "anyone sends a message" on public.contact_messages
  for insert to anon, authenticated with check (true);
drop policy if exists "admins read messages" on public.contact_messages;
create policy "admins read messages" on public.contact_messages
  for select to authenticated using (public.is_admin());
drop policy if exists "admins delete messages" on public.contact_messages;
create policy "admins delete messages" on public.contact_messages
  for delete to authenticated using (public.is_admin());

-- ------------------------------------------------------------------ access through the Data API
-- Given here so that it works even when the project does not grant API access to new tables automatically.
-- Row level security (above) still decides which rows each person may read or change.
grant usage on schema public to anon, authenticated;
grant select on public.videos, public.lesson_settings to anon, authenticated;
grant select on public.profiles to authenticated;
grant insert, update, delete on public.videos, public.lesson_settings to authenticated;
grant insert (name, email, topic, message) on public.contact_messages to anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_manager() to authenticated;
