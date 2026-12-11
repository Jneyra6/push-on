-- Push On update 002: bodyweight and sex for strength levels
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- Strength levels compare each lift to the lifter's bodyweight, with separate standards for men and women.
-- Both are optional. Group mates can see them (the app computes everyone's levels on the phone).

alter table public.profiles
  add column if not exists bodyweight numeric(5, 1) check (bodyweight between 25 and 700),
  add column if not exists bodyweight_unit text not null default 'lb' check (bodyweight_unit in ('lb', 'kg')),
  add column if not exists sex text check (sex in ('male', 'female'));

comment on column public.profiles.bodyweight is 'Optional; used for strength levels. In bodyweight_unit.';
comment on column public.profiles.sex is 'Optional; picks men''s or women''s strength standards. Null = average of both.';
