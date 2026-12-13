-- Auth can save its pre-confirmation app metadata again later in the same
-- transaction. Preserve the audited Beta grant across that stale second write.
-- The transaction-local target is set only by the one-time confirmation trigger.
create or replace function public.guard_teacher_access_metadata()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.raw_app_meta_data->>'teacher_access_status' is not null
    and (new.raw_app_meta_data->>'teacher_access_status') is distinct from
      (old.raw_app_meta_data->>'teacher_access_status')
    and coalesce(current_setting('wke.teacher_access_target',true),'') <> old.id::text then
    if coalesce(current_setting('wke.teacher_beta_verified_target',true),'') = old.id::text
      and old.raw_app_meta_data->>'teacher_access_status' = 'approved'
      and old.raw_app_meta_data->>'teacher_beta_pending_verification' = 'false'
      and new.raw_app_meta_data->>'teacher_access_status' = 'pending'
      and new.raw_app_meta_data->>'teacher_beta_pending_verification' = 'true'
      and new.raw_app_meta_data->>'role' = 'teacher'
      and new.raw_app_meta_data->>'teacher_experience' = 'beta' then
      new.raw_app_meta_data := new.raw_app_meta_data || jsonb_build_object(
        'teacher_access_status', 'approved', 'teacher_tier', 'light',
        'teacher_beta_pending_verification', false,
        'teacher_beta_approved_at', old.raw_app_meta_data->'teacher_beta_approved_at'
      );
      return new;
    end if;
    raise exception 'Use the audited teacher access operation to change account state';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_teacher_access_metadata() from public, anon, authenticated;

create or replace function public.approve_verified_teacher_beta()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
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
    perform set_config('wke.teacher_beta_verified_target', new.id::text, true);
  end if;
  return new;
end;
$$;
revoke all on function public.approve_verified_teacher_beta() from public, anon, authenticated;
