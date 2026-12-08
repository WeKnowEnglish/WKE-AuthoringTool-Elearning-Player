-- Static site files previously stored in web/public.
-- Public read. Writes are service-role only (no authenticated insert policy).
-- Separate from lesson_media and studio_media so teacher uploads stay distinct.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site_media',
  'site_media',
  true,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/ogg',
    'model/gltf-binary',
    'model/gltf+json',
    'application/json',
    'application/octet-stream'
  ]::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_media_public_read on storage.objects;
create policy site_media_public_read
  on storage.objects for select
  using (bucket_id = 'site_media');
