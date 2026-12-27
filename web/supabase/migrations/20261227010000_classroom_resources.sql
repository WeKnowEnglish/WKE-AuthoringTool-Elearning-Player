-- Native shared documents and teacher slide decks. Apply only after release review.
-- No Liveblocks ids, public channels, anonymous grants, or class-session FK:
-- general Beta UUID rooms and full vcs_* rooms share the same API contract.
create table public.classroom_resources (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('document','presentation')),
  title text not null check (char_length(title) between 1 and 160),
  state text not null check (char_length(state) between 1 and 1400000),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);
create index classroom_resources_teacher_idx on public.classroom_resources(teacher_id, updated_at desc);
create table public.classroom_resource_rooms (
  room_id text primary key check (room_id ~ '^(vcs_[A-Za-z0-9_-]{1,100}|[a-fA-F0-9-]{36})$'),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  resource_id uuid references public.classroom_resources(id),
  slide_index integer not null default 0 check (slide_index between 0 and 99),
  revision integer not null default 0 check (revision >= 0)
);
alter table public.classroom_resources enable row level security;
alter table public.classroom_resource_rooms enable row level security;
-- A learner's final in-flight keystrokes can finish saving after a teacher changes
-- tools. Access still requires CURRENT admission to the active room on every call.
create table public.classroom_resource_uses (
  room_id text not null references public.classroom_resource_rooms(room_id) on delete cascade,
  resource_id uuid not null references public.classroom_resources(id) on delete cascade,
  primary key(room_id, resource_id)
);
alter table public.classroom_resource_uses enable row level security;
revoke all on public.classroom_resource_uses from public, anon, authenticated;
grant select, insert on public.classroom_resource_uses to service_role;
revoke all on public.classroom_resources, public.classroom_resource_rooms from public, anon, authenticated;
grant select, insert, update, delete on public.classroom_resources, public.classroom_resource_rooms to service_role;
-- The server rechecks current ownership/seat/admission on every call. Updates use
-- revision compare-and-swap; failed comparisons re-merge CRDT changes, never overwrite.
