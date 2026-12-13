-- Public beta uses existing Light permissions. Only a NEW teacher signup can opt in.
-- Enable email confirmation in Supabase Auth before exposing this signup form.
create function public.initialize_teacher_beta_signup()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'teacher_beta_signup' = 'true'
    and new.raw_app_meta_data->>'role' is null
    and new.raw_app_meta_data->>'teacher_access_status' is null then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object(
        'role', 'teacher', 'teacher_tier', 'light',
        'teacher_experience', 'beta', 'teacher_access_status', 'pending',
        'teacher_beta_pending_verification', true
      );
  end if;
  return new;
end;
$$;
revoke all on function public.initialize_teacher_beta_signup() from public, anon, authenticated;
create trigger initialize_teacher_beta_signup before insert on auth.users
  for each row execute function public.initialize_teacher_beta_signup();

create function public.approve_verified_teacher_beta()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- This marker is server-managed and consumed once. Editing user metadata later,
  -- confirming another email, or signing in again cannot undo suspension.
  if new.email_confirmed_at is not null
    and new.raw_app_meta_data->>'teacher_beta_pending_verification' = 'true'
    and new.raw_app_meta_data->>'role' = 'teacher'
    and new.raw_app_meta_data->>'teacher_access_status' = 'pending'
    and (tg_op = 'INSERT' or old.raw_app_meta_data->>'teacher_access_status' = 'pending') then
    new.raw_app_meta_data := new.raw_app_meta_data || jsonb_build_object(
      'teacher_access_status', 'approved', 'teacher_tier', 'light',
      'teacher_beta_pending_verification', false,
      'teacher_beta_approved_at', now()
    );
    insert into public.admin_audit_log(actor_user_id, action, target_type, target_id, target_email, metadata)
      values (new.id, 'teacher_beta_auto_approved', 'teacher', new.id::text, new.email,
        jsonb_build_object('approvalMode', 'automatic_email_confirmation', 'tier', 'light'));
  end if;
  return new;
end;
$$;
revoke all on function public.approve_verified_teacher_beta() from public, anon, authenticated;
-- Trigger names determine order: initialization runs before this trigger on INSERT.
-- The lifecycle guard runs first when raw_app_meta_data is also explicitly updated;
-- it still rejects attempts to restore a suspended account.
create trigger zz_approve_verified_teacher_beta before insert or update of email_confirmed_at on auth.users
  for each row execute function public.approve_verified_teacher_beta();

create function public.teacher_beta_signup_ready()
returns boolean language sql stable set search_path = '' as $$ select true; $$;
revoke all on function public.teacher_beta_signup_ready() from public;
grant execute on function public.teacher_beta_signup_ready() to anon, authenticated, service_role;

-- Public trial teachers must not inherit legacy shared curriculum write access.
create function public.is_teacher_beta()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u where u.id = auth.uid()
      and u.raw_app_meta_data->>'teacher_experience' = 'beta'
      and coalesce(u.raw_app_meta_data->>'teacher_tier', 'light') <> 'plus'
  );
$$;
revoke all on function public.is_teacher_beta() from public;
grant execute on function public.is_teacher_beta() to authenticated, service_role;

do $$ declare table_name text; begin
  foreach table_name in array array['modules','lessons','lesson_screens','lesson_skills',
    'courses','tags','module_tags','grammar_modules'] loop
    execute format('create policy teacher_beta_no_shared_insert on public.%I
      as restrictive for insert to authenticated
      with check (not (select public.is_teacher_beta()))', table_name);
    execute format('create policy teacher_beta_no_shared_update on public.%I
      as restrictive for update to authenticated
      using (not (select public.is_teacher_beta()))
      with check (not (select public.is_teacher_beta()))', table_name);
    execute format('create policy teacher_beta_no_shared_delete on public.%I
      as restrictive for delete to authenticated
      using (not (select public.is_teacher_beta()))', table_name);
  end loop;
end $$;

create policy teacher_beta_own_media_queue on public.media_lexicon_match_queue
  as restrictive for all to authenticated
  using (not (select public.is_teacher_beta()) or created_by = (select auth.uid()))
  with check (not (select public.is_teacher_beta()) or created_by = (select auth.uid()));

create policy teacher_beta_enrolled_voice on public.student_voice_submissions
  as restrictive for all to authenticated
  using (not (select public.is_teacher_beta()) or exists (
    select 1 from public.class_enrollments ce join public.teacher_classes tc on tc.id = ce.class_id
    where ce.student_id = student_user_id and tc.teacher_id = (select auth.uid())
  ))
  with check (not (select public.is_teacher_beta()) or exists (
    select 1 from public.class_enrollments ce join public.teacher_classes tc on tc.id = ce.class_id
    where ce.student_id = student_user_id and tc.teacher_id = (select auth.uid())
  ));

create policy teacher_beta_enrolled_voice_storage on storage.objects
  as restrictive for select to authenticated
  using (bucket_id <> 'voice_submissions' or not (select public.is_teacher_beta()) or exists (
    select 1 from public.student_voice_submissions s where s.storage_path = name
  ));
