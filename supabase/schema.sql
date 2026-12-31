-- For Anushi — Hello 2027 Supabase Schema
-- Run this in Supabase Dashboard → SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).

grant usage on schema public to anon, authenticated;

-- 1. Sky Wish Lanterns
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  recipient text not null default 'Anushi' check (char_length(recipient) between 1 and 40),
  message text not null check (char_length(message) between 1 and 140),
  created_at timestamptz not null default now()
);

create index if not exists wishes_created_at_idx
  on public.wishes (created_at desc);

alter table public.wishes enable row level security;
grant select, insert on public.wishes to anon, authenticated;

drop policy if exists "Anyone can read public wishes" on public.wishes;
create policy "Anyone can read public wishes"
  on public.wishes for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can release a wish lantern" on public.wishes;
create policy "Anyone can release a wish lantern"
  on public.wishes for insert
  to anon, authenticated
  with check (
    char_length(trim(message)) between 1 and 140
    and char_length(trim(recipient)) between 1 and 40
  );

-- 2. Spark Rush 2027 Leaderboard
create table if not exists public.leaderboard_scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 24),
  score integer not null check (score >= 0 and score <= 50000),
  caught integer not null default 0 check (caught >= 0 and caught <= 5000),
  max_combo integer not null default 1 check (max_combo between 1 and 8),
  tier text not null default 'Spark Starter' check (char_length(tier) between 1 and 40),
  created_at timestamptz not null default now()
);

create index if not exists leaderboard_scores_rank_idx
  on public.leaderboard_scores (score desc, created_at asc);

alter table public.leaderboard_scores enable row level security;
grant select, insert on public.leaderboard_scores to anon, authenticated;

drop policy if exists "Anyone can view leaderboard" on public.leaderboard_scores;
create policy "Anyone can view leaderboard"
  on public.leaderboard_scores for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit a valid score" on public.leaderboard_scores;
create policy "Anyone can submit a valid score"
  on public.leaderboard_scores for insert
  to anon, authenticated
  with check (
    char_length(trim(player_name)) between 1 and 24
    and score >= 0 and score <= 50000
    and caught >= 0 and caught <= 5000
    and max_combo between 1 and 8
  );

-- 3. 3 Dreams for Us (Time Capsule — write-only for privacy!)
-- Only you can view submitted dreams inside Supabase Dashboard → Table Editor.
create table if not exists public.dreams_capsule (
  id uuid primary key default gen_random_uuid(),
  dream_1 text not null default '' check (char_length(dream_1) <= 120),
  dream_2 text not null default '' check (char_length(dream_2) <= 120),
  dream_3 text not null default '' check (char_length(dream_3) <= 120),
  created_at timestamptz not null default now()
);

create index if not exists dreams_capsule_created_idx
  on public.dreams_capsule (created_at desc);

alter table public.dreams_capsule enable row level security;
grant insert on public.dreams_capsule to anon, authenticated;

drop policy if exists "Visitors can seal 2027 dreams" on public.dreams_capsule;
create policy "Visitors can seal 2027 dreams"
  on public.dreams_capsule for insert
  to anon, authenticated
  with check (
    char_length(trim(dream_1)) > 0
    or char_length(trim(dream_2)) > 0
    or char_length(trim(dream_3)) > 0
  );
