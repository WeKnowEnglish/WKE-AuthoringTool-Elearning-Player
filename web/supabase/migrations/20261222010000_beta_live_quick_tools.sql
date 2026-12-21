-- Shared compact tools for Beta rooms. Independent of the activity revision
-- so a timer adjustment or a random pick does not reset private answers.
alter table public.beta_live_sessions
  add column tools_revision integer not null default 0,
  add column lesson_timer jsonb,
  add column roulette jsonb,
  add column picker_history uuid[] not null default '{}';

create function public.beta_live_quick_tool(sid uuid, payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  room public.beta_live_sessions;
  command text := payload->>'tool';
  now_ms bigint;
  remaining integer;
  duration integer;
  running_until bigint;
  timer_visible boolean;
  eligible uuid[];
  pool uuid[];
  picked uuid;
begin
  -- Use the same lock order and active-room checks as the Beta session command.
  select * into room from public.beta_live_sessions where id = sid for update;
  if not found or room.teacher_id is distinct from auth.uid()
      or not public.beta_live_teacher(room.teacher_id) then
    raise exception 'Classroom host required' using errcode = '42501';
  end if;
  if room.status <> 'active' or room.expires_at <= now() then
    raise exception 'Session ended' using errcode = 'P0001';
  end if;
  now_ms := floor(extract(epoch from clock_timestamp()) * 1000);

  if command = 'spin' then
    if coalesce((room.roulette->>'endsAt')::bigint, 0) > now_ms then
      raise exception 'The picker is already spinning' using errcode = 'P0001';
    end if;

    select array_agg(seat.user_id order by requested.position) into eligible
    from public.beta_live_seats seat
    join (
      select id, min(ord) as position
      from jsonb_array_elements_text(case when jsonb_typeof(payload->'participants') = 'array'
        then payload->'participants' else '[]'::jsonb end) with ordinality as candidate(id, ord)
      group by id
    ) requested on requested.id = seat.user_id::text
    where seat.session_id = sid and not seat.revoking and seat.lease_until > now();

    if coalesce(cardinality(eligible), 0) = 0 then
      raise exception 'Wait for a learner to join' using errcode = 'P0001';
    end if;

    select array_agg(id order by ord) into pool
    from unnest(eligible) with ordinality as entry(id, ord)
    where not (id = any(room.picker_history));
    if coalesce(cardinality(pool), 0) = 0 then
      pool := eligible;
      room.picker_history := '{}';
    end if;
    picked := pool[1 + floor(random() * cardinality(pool))::integer];

    update public.beta_live_sessions
    set roulette = jsonb_build_object(
      'sequence', eligible, 'winner', picked,
      'startsAt', now_ms + 1000, 'endsAt', now_ms + 3400
    ),
    picker_history = array_append(room.picker_history, picked),
    tools_revision = tools_revision + 1
    where id = sid;
  elsif command in ('show_timer','hide_timer','start_timer','stop_timer','adjust_timer') then
    duration := coalesce((room.lesson_timer->>'durationMs')::integer, 60000);
    running_until := (room.lesson_timer->>'endsAt')::bigint;
    remaining := coalesce((room.lesson_timer->>'remainingMs')::integer, duration);
    timer_visible := coalesce((room.lesson_timer->>'visible')::boolean, false);
    if running_until is not null then
      remaining := greatest(0, running_until - now_ms);
      if remaining = 0 then running_until := null; end if;
    end if;

    case command
      when 'show_timer' then timer_visible := true;
      when 'hide_timer' then timer_visible := false;
      when 'start_timer' then
        if running_until is null then
          if remaining = 0 then remaining := duration; end if;
          running_until := now_ms + remaining;
        end if;
        timer_visible := true;
      when 'stop_timer' then running_until := null;
      when 'adjust_timer' then
        if (payload->>'deltaMs') is null or (payload->>'deltaMs') not in ('-15000','15000') then
          raise exception 'Invalid timer adjustment' using errcode = '22023';
        end if;
        remaining := greatest(0, least(3600000, remaining + (payload->>'deltaMs')::integer));
        if running_until is not null then
          running_until := case when remaining > 0 then now_ms + remaining else null end;
        else
          duration := greatest(15000, remaining);
        end if;
    end case;

    update public.beta_live_sessions
    set lesson_timer = jsonb_build_object(
      'visible', timer_visible, 'durationMs', duration, 'remainingMs', remaining, 'endsAt', running_until
    ), tools_revision = tools_revision + 1
    where id = sid;
  else
    raise exception 'Unknown classroom tool' using errcode = '22023';
  end if;

  return public.beta_live_command('snapshot', sid, '{}'::jsonb);
end;
$$;
revoke all on function public.beta_live_quick_tool(uuid, jsonb) from public, anon;
grant execute on function public.beta_live_quick_tool(uuid, jsonb) to authenticated;
