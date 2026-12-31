-- Additive, disabled in application by default. Apply only to an approved isolated preview DB.
alter table public.class_sessions add column trial_native boolean not null default false;
alter table public.class_sessions add column trial_environment text;
alter table public.class_sessions add constraint trial_session_environment_key unique(id,trial_environment);
create policy class_sessions_hide_private_trials on public.class_sessions as restrictive for all
 to anon, authenticated using (not trial_native) with check (not trial_native);
-- Trial viewers use the authorized server snapshot stream, never public/private Realtime channels.
create policy realtime_deny_private_trial_topics on realtime.messages as restrictive for all
 to anon, authenticated using (coalesce(realtime.topic(),'') !~* '^classroom:vcs_trial_')
 with check (coalesce(realtime.topic(),'') !~* '^classroom:vcs_trial_');
alter table public.class_sessions add constraint trial_provider_exclusive check
  ((not trial_native and trial_environment is null and id !~* '^vcs_trial_') or
 (trial_native and trial_environment is not null and trial_environment in ('preview','production','local')
  and id ~ '^vcs_trial_[a-f0-9]{32}$' and class_id is null and not standalone_native_realtime and not class_linked_native_realtime));
create function public.lock_trial_provider() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.trial_native is distinct from old.trial_native or new.trial_environment is distinct from old.trial_environment then raise exception 'Fixed trial provider'; end if;
  return new;
end $$;
create trigger lock_trial_provider before update of trial_native,trial_environment on public.class_sessions
for each row execute function public.lock_trial_provider();

create table public.native_trials (
  session_id text primary key references public.class_sessions(id) on delete cascade,
  environment text not null check(environment in ('preview','production','local')),
  host_id uuid not null references auth.users(id),
  request_id uuid not null,
  state text not null default 'waiting' check (state in ('waiting','live','ended','expired')),
  expires_at timestamptz not null,
  invitation_hash text not null,
  generation integer not null default 1,
  qa boolean not null default true,
  media_cleanup_pending boolean not null default false,
  cleanup_generation integer,
  media_inflight integer not null default 0,
  media_busy_until timestamptz,
  host_last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  unique(host_id,request_id,environment), unique(session_id,environment),
  foreign key(session_id,environment) references public.class_sessions(id,trial_environment)
);
create table public.native_trial_leases (
  id uuid primary key,
  session_id text not null references public.native_trials(session_id) on delete cascade,
  environment text not null,
  generation integer not null,
  credential_hash text not null,
  -- Lead only. Never authentication, guardian permission, or marketing consent.
  parent_email text,
  followup_status text not null default 'new' check(followup_status in ('new','follow_up','contacted','closed')),
  followup_note text check(length(followup_note)<=1000),
  admitted_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(session_id,generation), unique(session_id,credential_hash),
  foreign key(session_id,environment) references public.native_trials(session_id,environment) on delete cascade
);
create table public.native_trial_events (
  session_id text not null references public.native_trials(session_id) on delete cascade,
  environment text not null,
  subject text not null,
  event text not null check(event in ('created','invitation','admitted','media_join','ended','cta','verified_parent','verified_parent_signup','student_link')),
  qa boolean not null,
  created_at timestamptz not null default now(),
  primary key(session_id,subject,event), foreign key(session_id,environment) references public.native_trials(session_id,environment) on delete cascade
);
create function public.lock_trial_environment() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.environment is distinct from old.environment then raise exception 'Fixed trial environment'; end if;
 return new;
end $$;
create trigger lock_native_trial_environment before update of environment on public.native_trials for each row execute function public.lock_trial_environment();
create trigger lock_native_trial_lease_environment before update of environment on public.native_trial_leases for each row execute function public.lock_trial_environment();
create trigger lock_native_trial_event_environment before update of environment on public.native_trial_events for each row execute function public.lock_trial_environment();
revoke all on function public.lock_trial_environment() from public,anon,authenticated;
-- Separate contact data from normal enrollment, attendance and Auth-user FKs.
alter table public.native_trials enable row level security;
alter table public.native_trial_leases enable row level security;
alter table public.native_trial_events enable row level security;
revoke all on public.native_trials, public.native_trial_leases, public.native_trial_events from public, anon, authenticated;
grant all on public.native_trials, public.native_trial_leases, public.native_trial_events to service_role;
revoke all on function public.lock_trial_provider() from public, anon, authenticated;

create function public.create_native_trial(p_environment text,p_session text, p_host uuid, p_request uuid, p_hash text,
  p_minutes integer, p_qa boolean, p_snapshot jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare existing text;
begin
  if p_environment is null or p_environment not in ('preview','production','local') or (p_environment <> 'production' and not p_qa) then raise exception 'Invalid trial environment'; end if;
  if p_minutes < 5 or p_minutes > 120 then raise exception 'Invalid expiry'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_environment || p_host::text || p_request::text,0));
  select session_id into existing from public.native_trials where environment=p_environment and host_id=p_host and request_id=p_request;
  if existing is not null then return existing; end if;
  insert into public.class_sessions(id,created_by,title,status,join_code,liveblocks_room_id,class_phase,session_kind,trial_native,trial_environment)
    values(p_session,p_host::text,'Private family trial','active',p_session,'native-'||p_session,'waiting','extra',true,p_environment);
  insert into public.native_trials(session_id,environment,host_id,request_id,expires_at,invitation_hash,qa)
    values(p_session,p_environment,p_host,p_request,now()+make_interval(mins=>p_minutes),p_hash,p_qa);
  insert into public.class_session_runtime_snapshots(session_id,state_version,snapshot_json,updated_by)
    values(p_session,1,p_snapshot,p_host::text);
  insert into public.native_trial_events(session_id,environment,subject,event,qa,created_at) values(p_session,p_environment,p_session,'created',p_qa,now());
  return p_session;
end $$;

-- Row lock serializes different browsers, reissue, end and admission. Retries reuse the same seat.
create function public.admit_native_trial(p_environment text,p_session text,p_invite text,p_credential text,p_id uuid,p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.native_trials; seat public.native_trial_leases;
begin
  select * into t from public.native_trials where session_id=p_session and environment=p_environment for update;
  if not found or t.state not in ('waiting','live') or t.expires_at<=now() or t.invitation_hash<>p_invite then return null; end if;
  select * into seat from public.native_trial_leases where session_id=p_session and generation=t.generation;
  if found then
    if seat.credential_hash=p_credential and seat.revoked_at is null then return seat.id; end if;
    return null;
  end if;
  insert into public.native_trial_leases(id,session_id,environment,generation,credential_hash,parent_email)
    values(p_id,p_session,p_environment,t.generation,p_credential,p_email);
  insert into public.native_trial_events(session_id,environment,subject,event,qa,created_at) values(p_session,p_environment,p_id::text,'admitted',t.qa,now()) on conflict do nothing;
  return p_id;
end $$;

create function public.transition_native_trial(p_environment text,p_session text,p_host uuid,p_action text,p_hash text default null,p_snapshot jsonb default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare t public.native_trials;
begin
  select * into t from public.native_trials where session_id=p_session and environment=p_environment and host_id=p_host for update;
  if not found then return false; end if;
  if p_action='end' or t.expires_at<=now() then
    update public.native_trials set state=case when expires_at<=now() then 'expired' else 'ended' end,
      ended_at=coalesce(ended_at,now()), media_cleanup_pending=true,
      cleanup_generation=case when media_cleanup_pending then cleanup_generation else generation end where session_id=p_session;
    update public.native_trial_leases set revoked_at=coalesce(revoked_at,now()) where session_id=p_session;
    update public.class_sessions set status='ended',class_phase='ended',ended_at=coalesce(ended_at,now()) where id=p_session;
    insert into public.native_trial_events(session_id,environment,subject,event,qa,created_at) values(p_session,p_environment,p_session,'ended',t.qa,now()) on conflict do nothing;
    return true;
  end if;
  if t.state not in ('waiting','live') then return false; end if;
  if p_action='start' then
    update public.native_trials set state='live' where session_id=p_session;
    update public.class_sessions set class_phase='live' where id=p_session;
  elsif p_action in ('invitation','reissue') and p_hash is not null then
    if p_action='reissue' then
      if t.media_cleanup_pending then raise exception 'Retry media cleanup first'; end if;
      if t.media_inflight>0 and t.media_busy_until>now() then raise exception 'Video is connecting; retry seat reissue shortly'; end if;
      update public.native_trial_leases set revoked_at=coalesce(revoked_at,now()) where session_id=p_session;
      update public.native_trials set generation=generation+1, media_cleanup_pending=true,cleanup_generation=generation where session_id=p_session;
      update public.class_sessions set daily_room_name=null,daily_room_url=null,daily_room_expires_at=null where id=p_session;
      -- A replacement seat must never inherit another family's writing or tool state.
      delete from public.classroom_resource_rooms where room_id=p_session;
      update public.class_session_runtime_snapshots s set state_version=s.state_version+1,
        snapshot_json=coalesce(p_snapshot,'{}'::jsonb)||jsonb_build_object('sessionId',p_session,'stateVersion',s.state_version+1,'status','active','updatedBy',p_host::text,'updatedAt',now()),
        updated_at=now(),updated_by=p_host::text where s.session_id=p_session;
    end if;
    update public.native_trials set invitation_hash=p_hash where session_id=p_session;
    insert into public.native_trial_events(session_id,environment,subject,event,qa,created_at) values(p_session,p_environment,p_session,'invitation',t.qa,now()) on conflict do nothing;
  else return false;
  end if;
  return true;
end $$;

revoke all on function public.create_native_trial(text,text,uuid,uuid,text,integer,boolean,jsonb),
 public.admit_native_trial(text,text,text,text,uuid,text), public.transition_native_trial(text,text,uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_native_trial(text,text,uuid,uuid,text,integer,boolean,jsonb),
 public.admit_native_trial(text,text,text,text,uuid,text), public.transition_native_trial(text,text,uuid,text,text,jsonb) to service_role;

-- A provider call can outlive an end request. Keep cleanup pending until all
-- bounded provider calls have finished (or their crash-recovery lease expires).
create function public.claim_trial_media(p_environment text,p_session text,p_generation integer,p_release boolean default false)
returns boolean language plpgsql security definer set search_path = '' as $$
declare t public.native_trials;
begin
 select * into t from public.native_trials where session_id=p_session and environment=p_environment for update;
 if not found or t.generation<>p_generation then return false; end if;
 if p_release then
   update public.native_trials set media_inflight=greatest(0,media_inflight-1) where session_id=p_session;
   return true;
 end if;
 if t.state not in ('waiting','live') or t.expires_at<=now() or t.media_cleanup_pending then return false; end if;
 update public.native_trials set media_inflight=case when media_busy_until>now() then media_inflight+1 else 1 end,
   media_busy_until=now()+interval '90 seconds' where session_id=p_session;
 return true;
end $$;
revoke all on function public.claim_trial_media(text,text,integer,boolean) from public,anon,authenticated;
grant execute on function public.claim_trial_media(text,text,integer,boolean) to service_role;

-- No automated outreach. Retain unverified leads 30 days; ephemeral room answers/ink 24h.
-- Preserve the normal compare-and-swap contract; trial writes additionally lock
-- lifecycle and recheck the durable host/lease inside the transaction.
create or replace function public.advance_class_session_runtime_snapshot(
 p_session_id text,p_expected_state_version bigint,p_snapshot jsonb,p_updated_by text
) returns setof public.class_session_runtime_snapshots
language plpgsql security definer set search_path = '' as $$
begin
 if exists(select 1 from public.class_sessions where id=p_session_id and trial_native) then return; end if;
 return query update public.class_session_runtime_snapshots s
  set state_version=s.state_version+1,
    snapshot_json=jsonb_set(jsonb_set(jsonb_set(p_snapshot,'{stateVersion}',to_jsonb(s.state_version+1),true),
      '{updatedAt}',to_jsonb(now()::text),true),'{updatedBy}',to_jsonb(p_updated_by),true),
    updated_at=now(),updated_by=p_updated_by
  where s.session_id=p_session_id and s.state_version=p_expected_state_version returning s.*;
end $$;
revoke all on function public.advance_class_session_runtime_snapshot(text,bigint,jsonb,text) from public,anon,authenticated;
grant execute on function public.advance_class_session_runtime_snapshot(text,bigint,jsonb,text) to service_role;

create function public.advance_native_trial_runtime_snapshot(p_environment text,
 p_session_id text,p_expected_state_version bigint,p_snapshot jsonb,p_updated_by text
) returns setof public.class_session_runtime_snapshots
language plpgsql security definer set search_path = '' as $$
declare t public.native_trials;
begin
 select * into t from public.native_trials where session_id=p_session_id and environment=p_environment for share;
  if not found or t.state not in ('waiting','live') or t.expires_at<=now() then return; end if;
  if p_updated_by<>t.host_id::text and not (t.state='live' and exists(
    select 1 from public.native_trial_leases where session_id=p_session_id and id::text=p_updated_by
      and generation=t.generation and revoked_at is null)) then return; end if;
 return query update public.class_session_runtime_snapshots s
  set state_version=s.state_version+1,
    snapshot_json=jsonb_set(jsonb_set(jsonb_set(p_snapshot,'{stateVersion}',to_jsonb(s.state_version+1),true),
      '{updatedAt}',to_jsonb(now()::text),true),'{updatedBy}',to_jsonb(p_updated_by),true),
    updated_at=now(),updated_by=p_updated_by
  where s.session_id=p_session_id and s.state_version=p_expected_state_version returning s.*;
end $$;
revoke all on function public.advance_native_trial_runtime_snapshot(text,text,bigint,jsonb,text) from public,anon,authenticated;
grant execute on function public.advance_native_trial_runtime_snapshot(text,text,bigint,jsonb,text) to service_role;

-- Trial documents are ephemeral copies. Never write family answers into a reusable teacher original.
alter table public.classroom_resources add column trial_session_id text references public.native_trials(session_id);
alter table public.classroom_resources add column trial_generation integer;
alter table public.classroom_resources add column trial_environment text;
alter table public.classroom_resources add constraint trial_resource_environment_fk foreign key(trial_session_id,trial_environment) references public.native_trials(session_id,environment);
alter table public.classroom_resources add constraint trial_resource_generation_scope check
  ((trial_session_id is null and trial_generation is null and trial_environment is null) or
   (trial_session_id is not null and trial_generation is not null and trial_generation>0 and trial_environment is not null));
create function public.lock_trial_resource_scope() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.trial_session_id is distinct from old.trial_session_id or new.trial_generation is distinct from old.trial_generation
 or new.trial_environment is distinct from old.trial_environment then raise exception 'Fixed trial resource scope'; end if;
 return new;
end $$;
create trigger lock_trial_resource_scope before update of trial_session_id,trial_generation,trial_environment on public.classroom_resources for each row execute function public.lock_trial_resource_scope();
revoke all on function public.lock_trial_resource_scope() from public,anon,authenticated;
create index classroom_resources_trial_session_idx on public.classroom_resources(trial_session_id) where trial_session_id is not null;
create function public.save_trial_resource(p_environment text,p_session text,p_actor text,p_id uuid,p_revision integer,p_state text)
returns setof public.classroom_resources language plpgsql security definer set search_path = '' as $$
declare t public.native_trials;
begin
 select * into t from public.native_trials where session_id=p_session and environment=p_environment for share;
 if not found or t.state not in ('waiting','live') or t.expires_at<=now() then return; end if;
 if p_actor<>t.host_id::text and not (t.state='live' and exists(
  select 1 from public.native_trial_leases where session_id=p_session and id::text=p_actor
    and generation=t.generation and revoked_at is null)) then return; end if;
 return query update public.classroom_resources r set state=p_state,revision=r.revision+1,updated_at=now()
  where r.id=p_id and r.trial_session_id=p_session and r.trial_environment=p_environment and r.trial_generation=t.generation and r.teacher_id=t.host_id and r.revision=p_revision
    and (p_actor=t.host_id::text or r.kind='document')
    and (exists(select 1 from public.classroom_resource_rooms rr where rr.room_id=p_session and rr.resource_id=p_id)
      or exists(select 1 from public.classroom_resource_uses u where u.room_id=p_session and u.resource_id=p_id))
  returning r.*;
end $$;
revoke all on function public.save_trial_resource(text,text,text,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.save_trial_resource(text,text,text,uuid,integer,text) to service_role;

create function public.select_trial_resource(p_environment text,p_session text,p_host uuid,p_generation integer,p_id uuid,p_revision integer,
 p_index integer,p_slide_id text,p_content_revision integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.native_trials; previous integer;
begin
 select * into t from public.native_trials where session_id=p_session and environment=p_environment and host_id=p_host for share;
 if not found or t.state not in ('waiting','live') or t.expires_at<=now() or t.generation<>p_generation then return null; end if;
 if p_id is not null and not exists(select 1 from public.classroom_resources
   where id=p_id and teacher_id=p_host and trial_session_id=p_session and trial_environment=p_environment and trial_generation=t.generation) then return null; end if;
 select revision into previous from public.classroom_resource_rooms where room_id=p_session;
 if coalesce(previous,0)<>p_revision then return null; end if;
 if previous is null then
  insert into public.classroom_resource_rooms(room_id,teacher_id,resource_id,revision,slide_index,slide_id,slide_content_revision)
    values(p_session,p_host,p_id,1,p_index,p_slide_id,p_content_revision) on conflict do nothing;
  if not found then return null; end if;
 else
  update public.classroom_resource_rooms set resource_id=p_id,revision=p_revision+1,slide_index=p_index,
    slide_id=p_slide_id,slide_content_revision=p_content_revision where room_id=p_session and revision=p_revision;
  if not found then return null; end if;
 end if;
 if p_id is not null then insert into public.classroom_resource_uses values(p_session,p_id) on conflict do nothing; end if;
 return jsonb_build_object('resource_id',p_id,'revision',p_revision+1,'slide_index',p_index,'slide_id',p_slide_id,'slide_content_revision',p_content_revision);
end $$;
revoke all on function public.select_trial_resource(text,text,uuid,integer,uuid,integer,integer,text,integer) from public,anon,authenticated;
grant execute on function public.select_trial_resource(text,text,uuid,integer,uuid,integer,integer,text,integer) to service_role;

create function public.cleanup_native_trials(p_environment text) returns void language plpgsql security definer set search_path = '' as $$
begin
 update public.native_trial_leases set parent_email=null,followup_note=null where environment=p_environment and admitted_at<now()-interval '30 days';
 delete from public.class_session_runtime_snapshots s using public.native_trials t
  where t.environment=p_environment and s.session_id=t.session_id and t.ended_at<now()-interval '24 hours';
 delete from public.classroom_resource_rooms r using public.native_trials t
  where t.environment=p_environment and r.room_id=t.session_id and t.ended_at<now()-interval '24 hours';
 delete from public.classroom_resources r using public.native_trials t
  where t.environment=p_environment and r.trial_session_id=t.session_id and t.ended_at<now()-interval '24 hours';
 delete from public.native_trials where environment=p_environment and ended_at<now()-interval '90 days' and not media_cleanup_pending;
end $$;

revoke all on function public.cleanup_native_trials(text) from public,anon,authenticated;
grant execute on function public.cleanup_native_trials(text) to service_role;
