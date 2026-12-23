-- Serialize the shared class directory across Beta and the full controller.
-- No existing rows are changed. Existing rooms finish on their owning controller.
create or replace function public.guard_classroom_directory_lifecycle()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.class_id is null then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('classroom:' || new.class_id::text, 0));

  -- A legacy launcher must never end only the directory half of a Beta room.
  if TG_OP = 'UPDATE' and old.status = 'active' and new.status <> 'active'
    and exists (select 1 from public.beta_live_sessions b
      where b.id::text = old.id::text and b.status = 'active' and b.expires_at > now()) then
    raise exception 'End the active classroom from its room before starting another.' using errcode = 'P0001';
  end if;

  if new.status = 'active' and exists (
    select 1 from public.class_sessions s
    where s.class_id = new.class_id and s.status = 'active' and s.id <> new.id
  ) then
    raise exception 'This class already has an active classroom. Rejoin or end it first.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_classroom_directory_lifecycle() from public, anon, authenticated;
create trigger class_sessions_guard_classroom_lifecycle
before insert or update of status, class_id on public.class_sessions
for each row execute function public.guard_classroom_directory_lifecycle();
