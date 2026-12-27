-- Standalone native classroom admission foundation. Existing rooms remain legacy.
-- Do not set standalone_native_realtime on an active legacy room or enable the
-- new provider until all server routes, presence, roster, and hosted tests pass.
alter table public.class_sessions
  add column if not exists standalone_native_realtime boolean not null default false;
alter table public.class_sessions
  add constraint class_sessions_standalone_native_only
  check (not standalone_native_realtime or class_id is null);

create or replace function public.lock_standalone_classroom_provider()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.standalone_native_realtime is distinct from new.standalone_native_realtime then
    raise exception 'The classroom provider is fixed for the life of the room.';
  end if;
  return new;
end;
$$;
revoke all on function public.lock_standalone_classroom_provider() from public, anon, authenticated;
create trigger class_sessions_lock_standalone_provider
before update of standalone_native_realtime on public.class_sessions
for each row execute function public.lock_standalone_classroom_provider();

create table public.classroom_standalone_memberships (
  session_id text not null references public.class_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  primary key (session_id, user_id),
  check (expires_at > joined_at)
);
alter table public.classroom_standalone_memberships enable row level security;
revoke all on public.classroom_standalone_memberships from public, anon, authenticated;
grant select, insert, update on public.classroom_standalone_memberships to service_role;

-- Called only from a trusted server route, AFTER current WKE-account and invite validation.
-- The exact invite must still match, and revoked members cannot rejoin using the same code.
create or replace function public.admit_standalone_classroom_member(
  p_session_id text, p_join_code text, p_user_id uuid
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare admitted uuid;
begin
  perform 1 from public.class_sessions cs
    where cs.id = p_session_id and cs.class_id is null
      and cs.standalone_native_realtime and cs.status = 'active' and cs.ended_at is null
      and cs.join_code = p_join_code and cs.created_by <> p_user_id::text
    for share;
  if not found then return false; end if;
  insert into public.classroom_standalone_memberships (session_id, user_id, expires_at)
    values (p_session_id, p_user_id, now() + interval '8 hours')
    on conflict (session_id, user_id) do update
      set expires_at = excluded.expires_at
      where public.classroom_standalone_memberships.revoked_at is null
    returning user_id into admitted;
  return admitted is not null;
end;
$$;
revoke all on function public.admit_standalone_classroom_member(text,text,uuid) from public, anon, authenticated;
grant execute on function public.admit_standalone_classroom_member(text,text,uuid) to service_role;

-- This is a server-only check even if a signed cookie is still valid.
create or replace function public.has_standalone_classroom_member(
  p_session_id text, p_user_id uuid
) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.classroom_standalone_memberships m
    join public.class_sessions cs on cs.id = m.session_id
    where m.session_id = p_session_id and m.user_id = p_user_id
      and m.revoked_at is null and m.expires_at > now()
      and cs.class_id is null and cs.standalone_native_realtime
      and cs.status = 'active' and cs.ended_at is null
  );
$$;
revoke all on function public.has_standalone_classroom_member(text,uuid) from public, anon, authenticated;
grant execute on function public.has_standalone_classroom_member(text,uuid) to service_role;

-- Trusted host removal, not an invitation-management endpoint. Verify host in caller.
create or replace function public.revoke_standalone_classroom_member(
  p_session_id text, p_host_id uuid, p_user_id uuid
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare removed uuid;
begin
  update public.classroom_standalone_memberships m
    set revoked_at = coalesce(m.revoked_at, now())
    from public.class_sessions cs
    where cs.id = m.session_id and cs.id = p_session_id
      and cs.class_id is null and cs.standalone_native_realtime
      and cs.created_by = p_host_id::text and m.user_id = p_user_id
    returning m.user_id into removed;
  return removed is not null;
end;
$$;
revoke all on function public.revoke_standalone_classroom_member(text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.revoke_standalone_classroom_member(text,uuid,uuid) to service_role;

-- Restricted private-topic authorization for admitted members. No raw roster reads,
-- blanket authenticated access, or client-originated state broadcasts.
create or replace function public.is_current_standalone_classroom_participant(p_topic text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and p_topic ~* '^classroom:vcs_[A-Z0-9]{6}$'
    and public.has_standalone_classroom_member(
      substring(p_topic from length('classroom:') + 1), auth.uid()
    );
$$;
revoke all on function public.is_current_standalone_classroom_participant(text) from public, anon;
grant execute on function public.is_current_standalone_classroom_participant(text) to authenticated;

create policy "native standalone members receive realtime"
  on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast','presence')
    and public.is_current_standalone_classroom_participant(realtime.topic()));
create policy "native standalone members track presence"
  on realtime.messages for insert to authenticated
  with check (realtime.messages.extension = 'presence'
    and public.is_current_standalone_classroom_participant(realtime.topic()));

comment on table public.classroom_standalone_memberships is
  'Server-issued signed-in membership for explicitly native one-off classrooms. Existing legacy rooms are unchanged.';
