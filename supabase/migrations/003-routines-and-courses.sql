-- Push On update 003: saved workouts you can follow, and course progress
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- routines            workouts you build and follow again (name + list of exercises with sets/reps/rest)
-- course_enrollments  the ready-made course each person is following (one at a time)
-- workouts            gains routine_id / course_id / course_day so the app knows which sessions are done
--
-- Group mates can see each other's saved workouts (to copy them) and courses; only you can change yours.

create table if not exists public.routines (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  items      jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists routines_user_idx on public.routines (user_id);

create table if not exists public.course_enrollments (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  course_id  text not null check (char_length(course_id) between 1 and 60),
  started_at timestamptz not null default now()
);

alter table public.workouts
  add column if not exists routine_id uuid references public.routines (id) on delete set null,
  add column if not exists course_id  text check (char_length(course_id) <= 60),
  add column if not exists course_day int  check (course_day between 0 and 1000);

alter table public.routines           enable row level security;
alter table public.course_enrollments enable row level security;

create policy "See your and your group mates' saved workouts" on public.routines
  for select to authenticated using (public.is_group_mate(user_id));
create policy "Save your own workouts" on public.routines
  for insert to authenticated with check (user_id = auth.uid());
create policy "Edit your own saved workouts" on public.routines
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Delete your own saved workouts" on public.routines
  for delete to authenticated using (user_id = auth.uid());

create policy "See your and your group mates' courses" on public.course_enrollments
  for select to authenticated using (public.is_group_mate(user_id));
create policy "Start a course" on public.course_enrollments
  for insert to authenticated with check (user_id = auth.uid());
create policy "Switch courses" on public.course_enrollments
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Leave a course" on public.course_enrollments
  for delete to authenticated using (user_id = auth.uid());
