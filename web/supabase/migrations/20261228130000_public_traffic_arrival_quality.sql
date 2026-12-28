-- New public arrival classifications. Do not infer host, client kind, or source
-- for previously stored rows; earlier/old-version rows remain unclassified.
alter table public.traffic_arrivals
  add column environment text check (environment in ('production','preview','qa','unknown')),
  add column traffic_kind text check (traffic_kind in ('browser_observed','known_automation','unknown')),
  add column source_group text check (source_group in ('direct','facebook','google','instagram','linkedin','bing','chatgpt','reddit','youtube','tiktok','email','other'));

create index traffic_arrivals_environment_date_idx
  on public.traffic_arrivals (environment, created_at desc);

-- Report aggregates only; historical rows may include private path IDs or
-- unrestricted campaign labels, so never return those fields for legacy rows.
create function public.public_traffic_arrival_report(p_environment text, p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
with relevant as (
  select landing_path, source_group, utm_campaign, traffic_kind
  from public.traffic_arrivals
  where created_at >= now() - make_interval(days => least(greatest(p_days,1),90))
    and ((p_environment = 'legacy' and environment is null) or
         (p_environment in ('production','preview','qa','unknown') and environment = p_environment))
), browser_seen as (
  select * from relevant where traffic_kind = 'browser_observed' and p_environment <> 'legacy'
), sources as (
  select coalesce(source_group,'unknown') as label, count(*)::int as arrivals
  from browser_seen group by 1 order by 2 desc, 1
), landings as (
  select landing_path as label, count(*)::int as arrivals
  from browser_seen group by 1 order by 2 desc, 1
), campaigns as (
  select coalesce(utm_campaign,'(untagged)') as label, count(*)::int as arrivals
  from browser_seen group by 1 order by 2 desc, 1
)
select jsonb_build_object(
  'total',(select count(*) from relevant),
  'browserObserved',(select count(*) from browser_seen),
  'knownAutomation',(select count(*) from relevant where traffic_kind='known_automation'),
  'unknownClient',(select count(*) from relevant where traffic_kind='unknown' or traffic_kind is null),
  'bySource',coalesce((select jsonb_agg(to_jsonb(sources)) from sources),'[]'::jsonb),
  'byLanding',coalesce((select jsonb_agg(to_jsonb(landings)) from landings),'[]'::jsonb),
  'byCampaign',coalesce((select jsonb_agg(to_jsonb(campaigns)) from campaigns),'[]'::jsonb)
);
$$;
revoke all on function public.public_traffic_arrival_report(text,integer) from public, anon, authenticated;
grant execute on function public.public_traffic_arrival_report(text,integer) to service_role;
