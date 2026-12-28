-- Preserve old room indices, but let new navigation survive deck reordering.
-- No backfill can decode a historical Yjs deck in SQL. Existing NULL identities
-- are pinned by the host before structural edits and on the next navigation.
alter table public.classroom_resource_rooms
  add column if not exists slide_id text,
  add column if not exists slide_content_revision integer not null default 0;
do $migration$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.classroom_resource_rooms'::regclass and conname = 'classroom_resource_room_slide_id_length') then
    alter table public.classroom_resource_rooms add constraint classroom_resource_room_slide_id_length check (slide_id is null or char_length(slide_id) between 1 and 80);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.classroom_resource_rooms'::regclass and conname = 'classroom_resource_room_slide_content_revision_nonnegative') then
    alter table public.classroom_resource_rooms add constraint classroom_resource_room_slide_content_revision_nonnegative check (slide_content_revision >= 0);
  end if;
end
$migration$;
