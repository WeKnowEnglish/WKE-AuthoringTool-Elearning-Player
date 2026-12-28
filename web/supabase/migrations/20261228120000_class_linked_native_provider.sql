-- Selected full class-linked rooms use a durable provider decision.
-- Existing rows remain compatibility; no rollout is performed by the migration.
alter table public.class_sessions
  add column if not exists class_linked_native_realtime boolean not null default false;

alter table public.class_sessions
  add constraint class_sessions_class_linked_native_only
  check (not class_linked_native_realtime or (class_id is not null and not standalone_native_realtime));

create function public.lock_class_linked_classroom_provider()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.class_linked_native_realtime is distinct from new.class_linked_native_realtime
     or (old.class_linked_native_realtime and old.class_id is distinct from new.class_id) then
    raise exception 'The classroom provider is fixed for the life of the room.';
  end if;
  return new;
end;
$$;
revoke all on function public.lock_class_linked_classroom_provider() from public, anon, authenticated;
create trigger class_sessions_lock_class_linked_provider
before update of class_linked_native_realtime, class_id on public.class_sessions
for each row execute function public.lock_class_linked_classroom_provider();

-- Keep old class-linked shadow permissions intact; native class participants
-- track presence only. Runtime commands must go through the authorized server.
-- Restrictive policies compose with the previously installed topic policies.
create policy "native class linked students enter only open rooms"
  on realtime.messages as restrictive for select to authenticated
  using (not exists (
    select 1 from public.class_sessions cs
    where realtime.topic() = ('classroom:' || cs.id)
      and cs.class_linked_native_realtime
      and (cs.ended_at is not null or (
        cs.class_phase not in ('waiting', 'live')
        and cs.created_by <> auth.uid()::text
        and not exists (select 1 from public.teacher_classes tc
          where tc.id = cs.class_id and tc.teacher_id = auth.uid())
      ))
  ));

create policy "native class linked participants track presence only"
  on realtime.messages as restrictive for insert to authenticated
  with check (not exists (
    select 1 from public.class_sessions cs
    where realtime.topic() = ('classroom:' || cs.id)
      and cs.class_linked_native_realtime
      and (realtime.messages.extension <> 'presence' or cs.ended_at is not null or (
        cs.class_phase not in ('waiting', 'live')
        and cs.created_by <> auth.uid()::text
        and not exists (select 1 from public.teacher_classes tc
          where tc.id = cs.class_id and tc.teacher_id = auth.uid())
      ))
  ));
