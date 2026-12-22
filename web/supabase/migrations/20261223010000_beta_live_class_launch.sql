-- Keep the Beta room and its seat cap. Link only newly opened rooms to a class.
alter table public.beta_live_sessions
  add column class_id uuid references public.teacher_classes(id) on delete cascade;
create index beta_live_sessions_active_class on public.beta_live_sessions(class_id)
  where status = 'active' and class_id is not null;

create function public.beta_live_class_member(class_key uuid, owner_id uuid, pupil uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teacher_classes c
    join public.class_enrollments e on e.class_id = c.id and e.student_id = pupil
    where c.id = class_key and c.teacher_id = owner_id and c.archived_at is null
  );
$$;

create or replace function public.beta_live_access(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.beta_live_sessions s
    where s.id = sid and public.beta_live_teacher(s.teacher_id)
    and (s.teacher_id = auth.uid() or exists(select 1 from public.beta_live_seats p
      join auth.users u on u.id = p.user_id
      where p.session_id = s.id and p.user_id = auth.uid()
        and u.raw_app_meta_data->>'role' = 'student'
        and not p.revoking and p.lease_until > now()
        and (s.class_id is null or public.beta_live_class_member(s.class_id, s.teacher_id, p.user_id)))));
$$;

alter function public.beta_live_command(text, uuid, jsonb) rename to beta_live_room_command;
revoke all on function public.beta_live_room_command(text, uuid, jsonb) from public, anon, authenticated;

create function public.beta_live_command(action text, sid uuid default null, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); room public.beta_live_sessions; linked_class uuid; class_title text; result jsonb;
begin
  if uid is null then raise exception 'Login required' using errcode = '42501'; end if;
  if action = 'create' then
    if not public.beta_live_teacher(uid) then raise exception 'Beta teacher required' using errcode = '42501'; end if;
    linked_class := (payload->>'classId')::uuid;
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 17));
    select * into room from public.beta_live_sessions where teacher_id = uid and status = 'active' and expires_at > now();
    if found and room.class_id is distinct from linked_class then
      raise exception 'End your current live session before switching classes';
    end if;
    if linked_class is not null then
      select title into class_title from public.teacher_classes
        where id = linked_class and teacher_id = uid and archived_at is null for share;
      if not found then raise exception 'Classroom permission required' using errcode = '42501'; end if;
      payload := jsonb_set(payload, '{title}', to_jsonb(class_title));
    end if;
    result := public.beta_live_room_command(action, sid, payload);
    if linked_class is not null and room.id is null then
      update public.beta_live_sessions set class_id = linked_class
        where id = (result->>'id')::uuid returning * into room;
      result := to_jsonb(room);
    end if;
    return result;
  end if;

  if action in ('join', 'reap') then
    select * into room from public.beta_live_sessions where id = sid for update;
    if room.class_id is not null and uid <> room.teacher_id then
      if not public.beta_live_class_member(room.class_id, room.teacher_id, uid) then
        raise exception 'Enrolled student required' using errcode = '42501';
      end if;
      -- This replaces only the invitation requirement; the original command
      -- still validates student role, Beta access and capacity.
      payload := jsonb_set(payload, '{invitation}', to_jsonb(room.invitation));
    end if;
  end if;
  return public.beta_live_room_command(action, sid, payload);
end;
$$;

create function public.beta_live_start_class(class_key uuid) returns jsonb
language sql volatile set search_path = '' as $$
  select public.beta_live_command('create', null, jsonb_build_object('classId', class_key));
$$;
revoke all on function public.beta_live_start_class(uuid) from public, anon;
grant execute on function public.beta_live_start_class(uuid) to authenticated;

create function public.beta_live_student_classes()
returns table (class_id uuid, session_id uuid, session_title text)
language sql stable security definer set search_path = '' as $$
  select s.class_id, s.id, s.title
  from public.beta_live_sessions s
  join auth.users u on u.id = auth.uid() and u.raw_app_meta_data->>'role' = 'student'
  where s.class_id is not null and s.status = 'active' and s.expires_at > now()
    and public.beta_live_teacher(s.teacher_id)
    and public.beta_live_class_member(s.class_id, s.teacher_id, u.id);
$$;

revoke all on function public.beta_live_class_member(uuid, uuid, uuid),
  public.beta_live_command(text, uuid, jsonb), public.beta_live_student_classes() from public, anon;
grant execute on function public.beta_live_command(text, uuid, jsonb), public.beta_live_student_classes() to authenticated;
