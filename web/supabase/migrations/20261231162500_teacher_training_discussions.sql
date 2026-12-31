-- Optional, separately consented adult teacher-training responses. Browser and
-- anonymous roles have NO table or function access. Trusted server authenticates
-- the actor, derives deployment environment and restricts each RPC purpose.
-- No access to private lesson drafts, student records or existing tables.
create table public.teacher_training_discussion_responses (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  environment text not null check (environment in ('production','preview','qa')),
  prompt_id text not null check (prompt_id in ('m01-learning-reflection','m01-classroom-approach','m01-lesson-repair')),
  display_name text,
  response text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
  consent_version text not null check (consent_version = 'teacher_training_discussion_v1'),
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references auth.users(id) on delete set null,
  withdrawn_at timestamptz,
  unique(teacher_id, environment, prompt_id),
  constraint training_discussion_content_status check (
    (status in ('pending','approved') and display_name is not null and response is not null
      and char_length(display_name) between 2 and 40 and display_name = btrim(display_name)
      and char_length(response) between 12 and 600 and response = btrim(response))
    or (status in ('rejected','withdrawn') and display_name is null and response is null)
  ),
  constraint training_discussion_withdrawn_at check ((status = 'withdrawn') = (withdrawn_at is not null))
);
create index training_discussion_public_idx on public.teacher_training_discussion_responses(environment,prompt_id,status,created_at desc);
create index training_discussion_review_idx on public.teacher_training_discussion_responses(environment,status,created_at desc);
alter table public.teacher_training_discussion_responses enable row level security;
revoke all on public.teacher_training_discussion_responses from public, anon, authenticated;
grant select, insert, update, delete on public.teacher_training_discussion_responses to service_role;
comment on table public.teacher_training_discussion_responses is
  'Explicit public-sharing consent for selected adult teacher training prompts. No direct browser access. Approved projection only; withdrawn and rejected content erased.';

-- The public projection intentionally contains NO response IDs, actor IDs, private
-- body, email, consent timestamps, moderation details or unapproved responses.
-- With a verified session the server may pass the signed-in viewer for own status only.
create function public.get_teacher_training_discussion(p_environment text, p_prompt text, p_viewer uuid)
returns jsonb language sql stable security invoker set search_path = pg_catalog, public as $$
  select jsonb_build_object('responses', coalesce((
    select jsonb_agg(jsonb_build_object('displayName', v.display_name, 'response', v.response) order by v.created_at desc)
    from (select display_name,response,created_at from public.teacher_training_discussion_responses
          where environment=p_environment and prompt_id=p_prompt and status='approved'
          order by created_at desc, id desc limit 30) v
  ), '[]'::jsonb), 'ownStatus', (
    select status from public.teacher_training_discussion_responses
    where environment=p_environment and prompt_id=p_prompt and teacher_id=p_viewer
  ));
$$;

-- One submission per teacher/prompt/deployment, including a permanent content-free
-- rejection/withdrawal tombstone. Actor-scoped transactional lock prevents concurrent
-- submissions to several prompts from bypassing the accepted-post cooldown.
create function public.submit_teacher_training_discussion(p_environment text, p_prompt text, p_actor uuid, p_name text, p_response text, p_consent boolean)
returns text language plpgsql volatile security invoker set search_path = pg_catalog, public as $$
begin
  if p_actor is null or p_consent is distinct from true then
    return 'invalid';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('teacher_training_discussion:' || p_actor::text || ':' || p_environment, 0));
  if exists (select 1 from public.teacher_training_discussion_responses
    where teacher_id=p_actor and environment=p_environment and prompt_id=p_prompt) then
    return 'duplicate';
  end if;
  if exists (select 1 from public.teacher_training_discussion_responses
    where teacher_id=p_actor and environment=p_environment and created_at > clock_timestamp() - interval '10 seconds') then
    return 'rate_limited';
  end if;
  insert into public.teacher_training_discussion_responses(teacher_id,environment,prompt_id,display_name,response,consent_version)
    values (p_actor,p_environment,p_prompt,p_name,p_response,'teacher_training_discussion_v1');
  return 'created';
end
$$;

-- Withdrawal needs only ownership (the server verifies the current auth user);
-- never permit an admin approval race to resurrect a withdrawn response.
create function public.withdraw_teacher_training_discussion(p_environment text,p_prompt text,p_actor uuid)
returns boolean language plpgsql volatile security invoker set search_path = pg_catalog, public as $$
begin
  update public.teacher_training_discussion_responses
  set status='withdrawn',display_name=null,response=null,withdrawn_at=now()
  where environment=p_environment and prompt_id=p_prompt and teacher_id=p_actor and status<>'withdrawn';
  return found or exists (select 1 from public.teacher_training_discussion_responses
    where environment=p_environment and prompt_id=p_prompt and teacher_id=p_actor and status='withdrawn');
end
$$;

-- This is an ADMIN-ONLY projection via the authenticated server route. Do not
-- expose actor IDs/email, and return only pending and currently visible rows.
create function public.review_teacher_training_discussions(p_environment text)
returns jsonb language sql stable security invoker set search_path = pg_catalog, public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id',v.id,'promptId',v.prompt_id,'displayName',v.display_name,'response',v.response,'status',v.status
    ) order by case v.status when 'pending' then 0 else 1 end, v.created_at desc), '[]'::jsonb)
  from (
    (select id,prompt_id,display_name,response,status,created_at from public.teacher_training_discussion_responses
      where environment=p_environment and status='pending' order by created_at asc,id asc limit 100)
    union all
    (select id,prompt_id,display_name,response,status,created_at from (
      select id,prompt_id,display_name,response,status,created_at, row_number() over(partition by prompt_id order by created_at desc,id desc) as position
      from public.teacher_training_discussion_responses where environment=p_environment and status='approved'
    ) visible where position<=30)
  ) v;
$$;

create function public.moderate_teacher_training_discussion(p_environment text,p_id uuid,p_admin uuid,p_action text)
returns boolean language plpgsql volatile security invoker set search_path = pg_catalog, public as $$
begin
  if p_admin is null then return false; end if;
  if p_action='approve' then
    update public.teacher_training_discussion_responses set status='approved',moderated_at=now(),moderated_by=p_admin
      where environment=p_environment and id=p_id and status='pending';
    return found;
  elsif p_action='reject' then
    update public.teacher_training_discussion_responses set status='rejected',display_name=null,response=null,moderated_at=now(),moderated_by=p_admin
      where environment=p_environment and id=p_id and status in ('pending','approved');
    return found;
  end if;
  return false;
end
$$;

revoke all on function public.get_teacher_training_discussion(text,text,uuid) from public,anon,authenticated;
revoke all on function public.submit_teacher_training_discussion(text,text,uuid,text,text,boolean) from public,anon,authenticated;
revoke all on function public.withdraw_teacher_training_discussion(text,text,uuid) from public,anon,authenticated;
revoke all on function public.review_teacher_training_discussions(text) from public,anon,authenticated;
revoke all on function public.moderate_teacher_training_discussion(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.get_teacher_training_discussion(text,text,uuid) to service_role;
grant execute on function public.submit_teacher_training_discussion(text,text,uuid,text,text,boolean) to service_role;
grant execute on function public.withdraw_teacher_training_discussion(text,text,uuid) to service_role;
grant execute on function public.review_teacher_training_discussions(text) to service_role;
grant execute on function public.moderate_teacher_training_discussion(text,uuid,uuid,text) to service_role;
