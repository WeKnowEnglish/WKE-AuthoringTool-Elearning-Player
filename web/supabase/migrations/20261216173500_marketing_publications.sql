-- All access is through the authenticated server; assets remain private.
create table if not exists public.marketing_publications (
  id uuid primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  published jsonb check (published is null or jsonb_typeof(published) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);
alter table public.marketing_publications enable row level security;
revoke all on public.marketing_publications from public, anon, authenticated;
grant select, insert, update, delete on public.marketing_publications to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wke-marketing-private', 'wke-marketing-private', false, 8388608,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
