-- Explicit adult requests for a one-time follow-up. No accounts are created,
-- and download unlocks are not treated as consent to contact.
create table public.adult_contact_leads (
  email text not null check (
    char_length(email) between 3 and 254 and email = lower(trim(email))
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  purpose text not null check (purpose in ('teacher_beta','parent_classes')),
  environment text not null check (environment in ('production','preview','qa')),
  placement text not null check (placement in ('homepage','resource_unlock','resources','families')),
  source_group text not null check (source_group in ('direct','facebook','google','instagram','linkedin','bing','other')),
  consent_version text not null check (consent_version = 'one_time_adult_contact_v1'),
  created_at timestamptz not null default now(),
  consented_at timestamptz not null default now(),
  constraint adult_contact_placement_matches_purpose check (
    (purpose = 'teacher_beta' and placement in ('homepage','resource_unlock','resources'))
    or (purpose = 'parent_classes' and placement = 'families')
  ),
  primary key (email, purpose, environment)
);
create index adult_contact_leads_env_date on public.adult_contact_leads(environment, consented_at desc);
alter table public.adult_contact_leads enable row level security;
revoke all on public.adult_contact_leads from public, anon, authenticated;
grant select, insert, update, delete on public.adult_contact_leads to service_role;
comment on table public.adult_contact_leads is
  'Service-only, explicit adult request for one reply about Teacher Beta or classes. Not a mailing list, not account creation, not student data.';

-- Existing unlock leads are separate records. Old rows retain null environment
-- and no contact permission. The upgrade never reclassifies historical rows.
alter table public.resource_download_leads
  add column environment text check (environment in ('production','preview','qa'));
create index resource_download_leads_environment_date
  on public.resource_download_leads(environment, created_at desc);
revoke all on public.resource_download_leads from public, anon, authenticated;
grant select, insert, delete on public.resource_download_leads to service_role;
comment on table public.resource_download_leads is
  'Resource access emails only. An unlock does not establish permission to contact. Historical rows without an environment remain unclassified.';
