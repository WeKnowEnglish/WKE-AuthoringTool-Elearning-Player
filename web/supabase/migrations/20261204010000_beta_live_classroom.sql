-- Independent beta runtime. No changes to legacy classrooms or student accounts.
create table public.beta_live_sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id),
  invitation uuid not null unique default gen_random_uuid(),
  title text not null default 'Live English' check (length(title) between 1 and 160),
  status text not null default 'active' check (status in ('active', 'ended')),
  activity_id uuid references public.studio_activities(id) on delete set null,
  screen_index integer not null default 0 check (screen_index >= 0),
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '4 hours')
);
create unique index beta_live_one_active_teacher on public.beta_live_sessions(teacher_id) where status = 'active';
create index beta_live_sessions_teacher on public.beta_live_sessions(teacher_id);
create index beta_live_sessions_activity on public.beta_live_sessions(activity_id);
create table public.beta_live_seats (
  session_id uuid not null references public.beta_live_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  lease_until timestamptz not null default (now() + interval '90 seconds'),
  revoking boolean not null default false,
  cleanup_id uuid,
  cleanup_until timestamptz,
  primary key(session_id, user_id)
);
create table public.beta_live_responses (
  session_id uuid not null references public.beta_live_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  revision integer not null,
  answer text not null check(length(answer) <= 2000),
  primary key(session_id, user_id, revision)
);
create index beta_live_seats_user on public.beta_live_seats(user_id);
create index beta_live_responses_user on public.beta_live_responses(user_id);

-- Read fresh server-managed metadata, rather than trusting stale JWT entitlements.
create function public.beta_live_teacher(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.users where id = uid
    and raw_app_meta_data->>'role' = 'teacher'
    and raw_app_meta_data->>'teacher_access_status' = 'approved'
    and raw_app_meta_data->>'teacher_tier' = 'light'
    and raw_app_meta_data->>'teacher_experience' = 'beta'
    and coalesce(raw_app_meta_data->>'must_change_password', 'false') not in ('true','1'));
$$;
create function public.beta_live_access(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.beta_live_sessions s
    where s.id = sid and public.beta_live_teacher(s.teacher_id)
    and (s.teacher_id = auth.uid() or exists(select 1 from public.beta_live_seats p
      join auth.users u on u.id = p.user_id
      where p.session_id = s.id and p.user_id = auth.uid()
        and u.raw_app_meta_data->>'role' = 'student'
        and not p.revoking and p.lease_until > now())));
$$;
alter table public.beta_live_sessions enable row level security;
alter table public.beta_live_seats enable row level security;
alter table public.beta_live_responses enable row level security;
revoke all on public.beta_live_sessions, public.beta_live_seats, public.beta_live_responses from anon, authenticated;
grant select on public.beta_live_sessions, public.beta_live_responses to authenticated;
grant all on public.beta_live_sessions, public.beta_live_seats, public.beta_live_responses to service_role;
create policy beta_live_read on public.beta_live_sessions for select to authenticated using(public.beta_live_access(id));
create policy beta_live_response_read on public.beta_live_responses for select to authenticated
  using(public.beta_live_access(session_id) and (user_id = auth.uid() or exists(
    select 1 from public.beta_live_sessions s where s.id = session_id and s.teacher_id = auth.uid())));

-- All commands serialize on the session row. Direct client table writes are forbidden.
create function public.beta_live_command(action text, sid uuid default null, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.beta_live_sessions; uid uuid := auth.uid(); host boolean; meta jsonb; stale uuid[]; claim uuid;
begin
  if uid is null then raise exception 'Login required' using errcode = '42501'; end if;
  select raw_app_meta_data into meta from auth.users where id = uid;
  if action = 'create' then
    if not public.beta_live_teacher(uid) then raise exception 'Beta teacher required' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 17));
    update public.beta_live_sessions set status = 'ended' where teacher_id = uid and expires_at <= now();
    select * into s from public.beta_live_sessions where teacher_id = uid and status = 'active';
    if not found then
      insert into public.beta_live_sessions(teacher_id, title) values(uid, coalesce(nullif(payload->>'title',''), 'Live English')) returning * into s;
    end if;
    return to_jsonb(s);
  end if;
  select * into s from public.beta_live_sessions where id = sid for update;
  if not found or not public.beta_live_teacher(s.teacher_id) then raise exception 'Classroom unavailable' using errcode = '42501'; end if;
  host := s.teacher_id = uid;
  if action = 'end' and host then
    update public.beta_live_sessions set status = 'ended', revision = revision + 1 where id = sid returning * into s;
    return to_jsonb(s);
  end if;
  if s.status <> 'active' or s.expires_at <= now() then raise exception 'Session ended' using errcode = 'P0001'; end if;
  if action in ('join','reap') then
    if not host and (meta->>'role' is distinct from 'student' or
      (payload->>'invitation' is distinct from s.invitation::text and not public.beta_live_access(sid))) then
      raise exception 'Authenticated student invitation required' using errcode = '42501';
    end if;
    if action = 'reap' then
      -- One cleanup request owns each expired seat. Concurrent join requests
      -- cannot eject a freshly reconnected user after an earlier cleanup finishes.
      claim := gen_random_uuid();
      with expired as (update public.beta_live_seats set revoking = true,
        cleanup_id = claim, cleanup_until = now() + interval '2 minutes'
        where session_id = sid and lease_until <= now()
          and (cleanup_until is null or cleanup_until <= now()) returning user_id)
        select array_agg(user_id) into stale from expired;
      return jsonb_build_object('users', coalesce(stale, '{}'::uuid[]), 'claim', claim);
    end if;
    if not host then
      if exists(select 1 from public.beta_live_seats where session_id = sid and user_id = uid and revoking) then
        raise exception 'Seat is being released. Please retry.';
      end if;
      if not exists(select 1 from public.beta_live_seats where session_id = sid and user_id = uid)
        and (select count(*) from public.beta_live_seats where session_id = sid) >= 3 then
        raise exception 'Classroom full (three students maximum)';
      end if;
      insert into public.beta_live_seats(session_id,user_id) values(sid,uid)
        on conflict(session_id,user_id) do update set lease_until = now() + interval '90 seconds';
    end if;
  elsif not public.beta_live_access(sid) then
    raise exception 'Classroom permission required' using errcode = '42501';
  elsif action = 'heartbeat' then
    update public.beta_live_seats set lease_until = now() + interval '90 seconds'
      where session_id = sid and user_id = uid and not revoking;
  elsif action = 'leave' then
    -- Keep admission reserved until any previously issued 60-second join token expires.
    update public.beta_live_seats set revoking = true where session_id = sid and user_id = uid;
  elsif action = 'present' and host then
    if payload->>'activityId' is not null and not exists(select 1 from public.studio_activities
      where id = (payload->>'activityId')::uuid and teacher_id = uid) then
      raise exception 'Choose an activity from your own bank' using errcode = '42501';
    end if;
    update public.beta_live_sessions set activity_id = (payload->>'activityId')::uuid,
      screen_index = coalesce((payload->>'screenIndex')::integer,0), revision = revision + 1
      where id = sid returning * into s;
  elsif action = 'answer' and not host then
    if (payload->>'revision')::integer is distinct from s.revision then raise exception 'Activity changed. Please try again.'; end if;
    insert into public.beta_live_responses values(sid,uid,s.revision,payload->>'answer')
      on conflict(session_id,user_id,revision) do update set answer = excluded.answer;
  elsif action <> 'snapshot' then
    raise exception 'Command not permitted' using errcode = '42501';
  end if;
  -- An admitted student can share this session's invitation, but authentication,
  -- student role and capacity are always enforced again for its recipient.
  return to_jsonb(s) || jsonb_build_object('student_count', (select count(*)
    from public.beta_live_seats where session_id = sid and not revoking and lease_until > now()));
end;
$$;
revoke all on function public.beta_live_teacher(uuid), public.beta_live_access(uuid), public.beta_live_command(text,uuid,jsonb) from public, anon;
grant execute on function public.beta_live_teacher(uuid), public.beta_live_access(uuid), public.beta_live_command(text,uuid,jsonb) to authenticated;
alter publication supabase_realtime add table public.beta_live_sessions, public.beta_live_responses;
