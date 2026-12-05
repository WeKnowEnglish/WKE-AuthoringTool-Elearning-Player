-- Beta access is separate from final recording approval. Only the trusted server
-- can change catalog rows; authenticated teachers retain SELECT-only grants.
alter table public.wke_library_items
  add column if not exists beta_available boolean not null default false;
revoke insert, update, delete on public.wke_library_items from anon, authenticated;

create or replace function public.teacher_support_contact_approved(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users u where u.id = p_user_id
      and (u.raw_app_meta_data->>'role' = 'teacher' or lower(u.email) = 'bradydmyers@gmail.com')
      and coalesce(u.raw_app_meta_data->>'teacher_access_status','approved') = 'approved'
  );
$$;

create or replace function public.teacher_support_contact_admin(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.teacher_support_contact_approved(p_user_id) and exists (
    select 1 from auth.users u where u.id = p_user_id
      and (lower(coalesce(u.raw_app_meta_data->>'admin','')) in ('true','1')
        or lower(u.email) = 'bradydmyers@gmail.com')
  );
$$;

create or replace function public.teacher_can_message_user(p_other_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_teacher() and p_other_user_id <> auth.uid()
    and public.teacher_support_contact_approved(p_other_user_id)
    and (public.teacher_support_contact_admin(auth.uid())
      or public.teacher_support_contact_admin(p_other_user_id));
$$;

create or replace function public.teacher_can_send_to_conversation(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_teacher() and public.teacher_is_conversation_member(p_conversation_id)
    and exists (
      select 1 from public.teacher_conversations c where c.id = p_conversation_id and (
        (c.conversation_type = 'announcement' and public.teacher_support_contact_admin(auth.uid()))
        or (c.conversation_type = 'direct'
          and (select count(*) from public.teacher_conversation_members m where m.conversation_id = c.id) = 2
          and exists (select 1 from public.teacher_conversation_members other_member
            where other_member.conversation_id = c.id and other_member.user_id <> auth.uid()
              and public.teacher_can_message_user(other_member.user_id)))
      )
    );
$$;

-- Directory visibility alone is not authority to contact another teacher.
drop policy if exists teacher_profiles_select_directory on public.teacher_profiles;
create policy teacher_profiles_select_directory on public.teacher_profiles
  for select to authenticated using (
    public.is_teacher() and (user_id = auth.uid()
      or (directory_visible and public.teacher_can_message_user(user_id)))
  );

-- Restrictive, so another permissive policy cannot reopen peer-to-peer sending.
drop policy if exists teacher_messages_admin_contact_only on public.teacher_messages;
create policy teacher_messages_admin_contact_only on public.teacher_messages
  as restrictive for insert to authenticated with check (
    sender_id = auth.uid() and public.teacher_can_send_to_conversation(conversation_id)
  );

create or replace function public.get_or_create_teacher_direct_conversation(p_other_user_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_current_user_id uuid := auth.uid();
  v_pair_key text;
  v_conversation_id uuid;
begin
  if v_current_user_id is null or not public.is_teacher() then
    raise exception 'Teacher authentication required';
  end if;
  if p_other_user_id is null or not public.teacher_can_message_user(p_other_user_id) then
    raise exception 'Teachers can message administrators only';
  end if;
  if not exists (select 1 from public.teacher_profiles where user_id = p_other_user_id and directory_visible) then
    raise exception 'This contact is not available for messaging';
  end if;
  v_pair_key := case when v_current_user_id::text < p_other_user_id::text
    then v_current_user_id::text || ':' || p_other_user_id::text
    else p_other_user_id::text || ':' || v_current_user_id::text end;
  insert into public.teacher_conversations(conversation_type,created_by,direct_pair_key)
    values ('direct',v_current_user_id,v_pair_key)
    on conflict (direct_pair_key) do update set updated_at = public.teacher_conversations.updated_at
    returning id into v_conversation_id;
  insert into public.teacher_conversation_members(conversation_id,user_id)
    values (v_conversation_id,v_current_user_id),(v_conversation_id,p_other_user_id)
    on conflict (conversation_id,user_id) do update set archived_at = null;
  return v_conversation_id;
end;
$$;

create or replace function public.teacher_is_beta_library_user()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_teacher() and (public.teacher_support_contact_admin(auth.uid()) or exists (
    select 1 from auth.users u where u.id = auth.uid()
      and u.raw_app_meta_data->>'teacher_experience' = 'beta'
      and coalesce(u.raw_app_meta_data->>'teacher_tier','light') <> 'plus'
  ));
$$;

drop policy if exists wke_library_items_teacher_select_beta on public.wke_library_items;
create policy wke_library_items_teacher_select_beta on public.wke_library_items
  for select to authenticated using (
    status = 'pending' and beta_available and public.teacher_is_beta_library_user()
  );

-- Enable only the 32 curated, administrator-owned starter snapshots. No private
-- bank drafts or other teachers' pending submissions are released by this change.
update public.wke_library_items item set beta_available = true
where item.status = 'pending' and item.source->>'via' = 'curated_collection'
  and item.slug ~ '^collection-(colours|school|family|home|animals|toys|routines|hobbies)-(learn|recognize|listen|apply)-v1$'
  and public.teacher_support_contact_admin(item.created_by);

revoke all on function public.teacher_support_contact_approved(uuid) from public, anon, authenticated;
revoke all on function public.teacher_support_contact_admin(uuid) from public, anon, authenticated;
revoke all on function public.teacher_can_message_user(uuid) from public, anon;
revoke all on function public.teacher_can_send_to_conversation(uuid) from public, anon;
revoke all on function public.teacher_is_beta_library_user() from public, anon;
revoke all on function public.get_or_create_teacher_direct_conversation(uuid) from public, anon;
grant execute on function public.teacher_can_message_user(uuid) to authenticated;
grant execute on function public.teacher_can_send_to_conversation(uuid) to authenticated;
grant execute on function public.teacher_is_beta_library_user() to authenticated;
grant execute on function public.get_or_create_teacher_direct_conversation(uuid) to authenticated;

comment on column public.wke_library_items.beta_available is
  'Approved for the teacher beta pilot; does not certify recordings or change final publication status.';
