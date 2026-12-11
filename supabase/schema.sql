-- Push On database setup
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste this file -> Run.
--
-- Tables
--   profiles       one row per person (name + emoji), created automatically at sign-up
--   groups         a crew of friends/family, joined with a short invite code
--   group_members  who is in which group
--   workouts       one workout session by one person
--   workout_sets   the sets inside a workout (exercise, reps, weight)
--
-- Privacy (row level security)
--   You can see your own data, plus profiles and workouts of people who share a group with you.
--   You can only add, change or delete your own workouts.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New lifter' check (char_length(display_name) between 1 and 40),
  avatar_emoji text not null default '💪' check (char_length(avatar_emoji) between 1 and 8),
  created_at   timestamptz not null default now()
);

create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  invite_code text not null unique
              default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table public.group_members (
  group_id  uuid not null references public.groups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.workouts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null default 'Workout' check (char_length(title) between 1 and 60),
  performed_at timestamptz not null default now(),
  notes        text check (char_length(notes) <= 500),
  created_at   timestamptz not null default now()
);

create table public.workout_sets (
  id         uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise   text not null check (char_length(exercise) between 1 and 60),
  set_number int  not null check (set_number between 1 and 50),
  reps       int  check (reps between 0 and 1000),
  weight     numeric(6, 2) check (weight between 0 and 2000),
  unit       text not null default 'lb' check (unit in ('lb', 'kg')),
  created_at timestamptz not null default now()
);

create index workouts_user_performed_idx on public.workouts (user_id, performed_at desc);
create index workout_sets_workout_idx on public.workout_sets (workout_id);
create index group_members_user_idx on public.group_members (user_id);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so privacy rules don't loop on themselves)
-- ---------------------------------------------------------------------------

-- Is the signed-in person a member of this group?
create function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

-- Does the signed-in person share at least one group with this person (or is it themselves)?
create function public.is_group_mate(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select other = auth.uid() or exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid() and theirs.user_id = other
  );
$$;

-- Join a group with its invite code. Returns the group id.
create function public.join_group(code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  gid uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  select id into gid from public.groups where invite_code = upper(trim(code));
  if gid is null then
    raise exception 'No group has that invite code';
  end if;
  insert into public.group_members (group_id, user_id)
  values (gid, auth.uid())
  on conflict do nothing;
  return gid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Automatic rows
-- ---------------------------------------------------------------------------

-- Make a profile for every new sign-up.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'New lifter')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Whoever creates a group becomes its owner.
create function public.handle_new_group()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger on_group_created
  after insert on public.groups
  for each row execute function public.handle_new_group();

-- ---------------------------------------------------------------------------
-- Privacy rules
-- ---------------------------------------------------------------------------

alter table public.profiles      enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.workouts      enable row level security;
alter table public.workout_sets  enable row level security;

-- profiles
create policy "See yourself and your group mates" on public.profiles
  for select to authenticated using (public.is_group_mate(id));
create policy "Edit your own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- groups
create policy "See groups you are in" on public.groups
  for select to authenticated using (public.is_group_member(id) or created_by = auth.uid());
create policy "Create a group" on public.groups
  for insert to authenticated with check (created_by = auth.uid());
create policy "Owner renames the group" on public.groups
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "Owner deletes the group" on public.groups
  for delete to authenticated using (created_by = auth.uid());

-- group_members (joining happens through join_group(), not direct inserts)
create policy "See members of your groups" on public.group_members
  for select to authenticated using (public.is_group_member(group_id));
create policy "Leave a group, or owner removes a member" on public.group_members
  for delete to authenticated using (
    user_id = auth.uid()
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.created_by = auth.uid()
    )
  );

-- workouts
create policy "See your workouts and your group mates'" on public.workouts
  for select to authenticated using (public.is_group_mate(user_id));
create policy "Log your own workouts" on public.workouts
  for insert to authenticated with check (user_id = auth.uid());
create policy "Edit your own workouts" on public.workouts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Delete your own workouts" on public.workouts
  for delete to authenticated using (user_id = auth.uid());

-- workout_sets follow their workout
create policy "See sets of workouts you can see" on public.workout_sets
  for select to authenticated using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and public.is_group_mate(w.user_id)
    )
  );
create policy "Add sets to your own workouts" on public.workout_sets
  for insert to authenticated with check (
    exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())
  );
create policy "Edit sets in your own workouts" on public.workout_sets
  for update to authenticated
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));
create policy "Delete sets in your own workouts" on public.workout_sets
  for delete to authenticated using (
    exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())
  );

-- Only signed-in people may call the helper functions.
revoke execute on function public.is_group_member(uuid) from public, anon;
revoke execute on function public.is_group_mate(uuid)   from public, anon;
revoke execute on function public.join_group(text)      from public, anon;
grant  execute on function public.is_group_member(uuid) to authenticated;
grant  execute on function public.is_group_mate(uuid)   to authenticated;
grant  execute on function public.join_group(text)      to authenticated;
