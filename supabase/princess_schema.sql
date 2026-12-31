-- Princess's 2027 Adventure — Supabase Postgres Schema
-- Run this in Supabase Dashboard → SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).

create table if not exists public.princess_adventure_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  event_type text not null check (
    event_type in (
      'quiz_answer',
      'gift_opened',
      'wish_list_saved',
      'star_found',
      'final_wish'
    )
  ),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists princess_events_session_idx
  on public.princess_adventure_events (session_id, created_at asc);

create index if not exists princess_events_created_idx
  on public.princess_adventure_events (created_at desc);

alter table public.princess_adventure_events enable row level security;

grant usage on schema public to anon, authenticated;
-- Write-only for visitors so her answers & private note stay visible only to you
-- in the Supabase Dashboard (Table Editor).
grant insert on public.princess_adventure_events to anon, authenticated;

drop policy if exists "Visitors can submit adventure events" on public.princess_adventure_events;
create policy "Visitors can submit adventure events"
  on public.princess_adventure_events for insert
  to anon, authenticated
  with check (
    event_type in (
      'quiz_answer',
      'gift_opened',
      'wish_list_saved',
      'star_found',
      'final_wish'
    )
    and octet_length(payload::text) <= 2048
  );
