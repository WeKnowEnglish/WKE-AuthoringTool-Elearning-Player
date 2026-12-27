-- Separate new file requests by the actual site/QA tag. Leave older events unclassified.
alter table public.resource_download_events add column environment text check (environment in ('production','preview','qa'));
create index resource_download_events_environment_date on public.resource_download_events(environment, created_at desc);

-- First-party, pseudonymous milestones. One row per browser / environment / stage.
create table public.teacher_conversion_events (
  visitor_id text not null check (visitor_id ~ '^[0-9a-fA-F-]{16,64}$'),
  environment text not null check (environment in ('production','preview','qa')),
  event text not null check (event in ('landing_view','resource_preview','activity_preview','activity_play','download_unlock_viewed','download_unlock_submitted','download_unlock_validation_blocked','download_unlock_request_failed','download_unlock_succeeded','download_unlock_failed','download_started','download_delivered','download_delivery_failed','signup_clicked','signup_form_opened','signup_validation_blocked','signup_submit_clicked','signup_request_failed','signup_submitted','signup_response','signup_failed_validation','signup_failed_rate_limit','signup_failed_unavailable','signup_failed_provider','account_created','email_confirmed','first_activity_saved','first_class_created')),
  landing_group text not null check (landing_group in ('/','/english-teaching-platform','/teach-english-online','/esl-activities-for-kids','/resources','/articles','/articles/no-prep-english-games','/articles/*','/resources/*','signup entry','other')),
  source_group text not null check (source_group in ('direct','facebook','google','instagram','linkedin','bing','other')),
  device_group text not null check (device_group in ('desktop','mobile','unknown')),
  created_at timestamptz not null default now(),
  primary key(visitor_id, environment, event)
);
alter table public.teacher_conversion_events enable row level security;
revoke all on public.teacher_conversion_events from public, anon, authenticated;
grant select, insert, update on public.teacher_conversion_events to service_role;
create index teacher_conversion_event_date on public.teacher_conversion_events(environment, created_at);

-- The signup action must have recorded a submission before an account can be
-- attributed. Copy only the validated dimensions from that row, never Auth PII.
create function public.record_teacher_conversion_milestone(meta jsonb, stage text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.teacher_conversion_events(visitor_id, environment, event, landing_group, source_group, device_group)
  select visitor_id, environment, stage, landing_group, source_group, device_group
  from public.teacher_conversion_events
  where visitor_id = meta->'signup_attribution'->>'visitorId'
    and environment = meta->>'signup_conversion_environment'
    and event = 'signup_submitted'
  on conflict do nothing;
exception when others then
  -- Tracking must never prevent account creation or teacher work.
  raise warning 'teacher conversion milestone failed: %', sqlstate;
end;
$$;
revoke all on function public.record_teacher_conversion_milestone(jsonb,text) from public, anon, authenticated;

create function public.track_teacher_conversion_auth()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'role' = 'teacher'
    and new.raw_app_meta_data->>'teacher_experience' = 'beta'
    and new.raw_user_meta_data->>'teacher_beta_signup' = 'true' then
    if tg_op = 'INSERT' then
      perform public.record_teacher_conversion_milestone(new.raw_user_meta_data,'account_created');
    end if;
    if new.email_confirmed_at is not null then
      if tg_op = 'INSERT' then
        perform public.record_teacher_conversion_milestone(new.raw_user_meta_data,'email_confirmed');
      elsif old.email_confirmed_at is null then
        perform public.record_teacher_conversion_milestone(new.raw_user_meta_data,'email_confirmed');
      end if;
    end if;
  end if;
  return new;
exception when others then
  raise warning 'teacher conversion auth failed: %', sqlstate;
  return new;
end;
$$;
revoke all on function public.track_teacher_conversion_auth() from public, anon, authenticated;
create trigger track_teacher_conversion_auth after insert or update of email_confirmed_at on auth.users
for each row execute function public.track_teacher_conversion_auth();

create function public.track_teacher_conversion_activation()
returns trigger language plpgsql security definer set search_path = '' as $$
declare meta jsonb;
begin
  select raw_user_meta_data into meta from auth.users
  where id = new.teacher_id and raw_app_meta_data->>'role' = 'teacher'
    and raw_app_meta_data->>'teacher_experience' = 'beta'
    and email_confirmed_at is not null;
  if meta is not null then
    perform public.record_teacher_conversion_milestone(meta,
      case when tg_table_name = 'studio_activities' then 'first_activity_saved' else 'first_class_created' end);
  end if;
  return new;
exception when others then
  raise warning 'teacher conversion activation failed: %', sqlstate;
  return new;
end;
$$;
revoke all on function public.track_teacher_conversion_activation() from public, anon, authenticated;
create trigger track_teacher_first_activity after insert on public.studio_activities
for each row execute function public.track_teacher_conversion_activation();
create trigger track_teacher_first_class after insert on public.teacher_classes
for each row execute function public.track_teacher_conversion_activation();

-- Aggregated browser cohorts; no visitor identifiers returned. A direct signup
-- can bypass earlier landing/CTA steps; later milestones need not be monotonic.
create function public.teacher_conversion_report(p_environment text, p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
with first_seen as (
  select distinct on (visitor_id) visitor_id, landing_group, source_group, device_group, created_at
  from public.teacher_conversion_events
  where environment = p_environment
  order by visitor_id, created_at, event
), cohort as (
  select * from first_seen where created_at >= now() - make_interval(days => least(greatest(p_days,1),90))
), observed as (
  select c.*, e.event from cohort c join public.teacher_conversion_events e using(visitor_id)
  where e.environment = p_environment
), slices as (
  select 'source' as dimension, source_group as label, event from observed
  union all select 'landing', landing_group, event from observed
  union all select 'device', device_group, event from observed
), aggregate_slices as (
  select dimension,label,event,count(*)::int as count from slices group by dimension,label,event
), pairs(from_event,to_event) as (
  values ('landing_view','resource_preview'),('resource_preview','activity_preview'),('activity_preview','activity_play'),('activity_play','signup_clicked'),
    ('download_unlock_viewed','download_unlock_submitted'),('download_unlock_submitted','download_unlock_succeeded'),('download_started','download_delivered'),('download_delivered','signup_clicked'),
    ('landing_view','signup_clicked'),('signup_clicked','signup_form_opened'),
    ('signup_form_opened','signup_submit_clicked'),('signup_submit_clicked','signup_submitted'),('signup_submitted','account_created'),
    ('account_created','email_confirmed'),('email_confirmed','first_activity_saved'),
    ('email_confirmed','first_class_created')
), transitions as (
  select p.from_event,p.to_event,count(a.visitor_id)::int as started,
    count(b.visitor_id)::int as reached
  from pairs p
  left join observed a on a.event = p.from_event
  left join observed b on b.visitor_id = a.visitor_id and b.event = p.to_event
  group by p.from_event,p.to_event
), totals as (
  select event,count(*)::int as count from observed group by event
)
select jsonb_build_object(
  'visitors',(select count(*) from cohort),
  'events',coalesce((select jsonb_object_agg(event,count) from totals),'{}'::jsonb),
  'transitions',coalesce((select jsonb_agg(to_jsonb(transitions)) from transitions),'[]'::jsonb),
  'segments',coalesce((select jsonb_agg(to_jsonb(aggregate_slices)) from aggregate_slices),'[]'::jsonb)
);
$$;
revoke all on function public.teacher_conversion_report(text,integer) from public, anon, authenticated;
grant execute on function public.teacher_conversion_report(text,integer) to service_role;
