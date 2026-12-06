-- Durable account history, independent of application signup entry points.
-- Auth roles come from server-managed app metadata, never user-editable fields.
create index admin_audit_log_target_created_idx on public.admin_audit_log(target_type, created_at desc, id desc);
create index admin_audit_log_order_idx on public.admin_audit_log(created_at desc, id desc);
create unique index admin_account_created_once on public.admin_audit_log(target_id) where action='account.created';

create function public.record_account_history()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_role text := new.raw_app_meta_data->>'role';
  v_metadata jsonb;
begin
  if v_role is null or v_role not in ('teacher','student') then return new; end if;
  -- Explicitly identified QA accounts are excluded; no arbitrary Auth metadata
  -- or email-link credentials are copied into the history.
  if new.raw_app_meta_data->>'teacher_beta_test_account' = 'true' then return new; end if;
  v_metadata := jsonb_build_object('source','auth',
    'display_name',left(coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'username',''),120),
    'learning_band',case when new.raw_user_meta_data->>'learning_band' in ('a1','a2','b1') then new.raw_user_meta_data->>'learning_band' end,
    'experience',case when v_role='teacher' and new.raw_app_meta_data->>'teacher_experience'='beta' then 'beta' end);
  if tg_op = 'INSERT' or old.raw_app_meta_data->>'role' is distinct from v_role then
    insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,target_email,metadata,created_at)
    values(new.id,'account.created',v_role,new.id::text,case when v_role='teacher' then new.email end,v_metadata,new.created_at)
    on conflict do nothing;
  end if;
  if tg_op = 'UPDATE' then
    if old.last_sign_in_at is null and new.last_sign_in_at is not null then
      insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,target_email,metadata)
      values(new.id,'account.first_login',v_role,new.id::text,case when v_role='teacher' then new.email end,v_metadata);
    end if;
    if old.email_confirmed_at is null and new.email_confirmed_at is not null and v_role='teacher' then
      insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,target_email,metadata)
      values(new.id,'account.email_confirmed',v_role,new.id::text,new.email,v_metadata);
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.record_account_history() from public,anon,authenticated;
create trigger account_history_created after insert on auth.users
  for each row execute function public.record_account_history();
create trigger account_history_milestones after update of last_sign_in_at,email_confirmed_at,raw_app_meta_data on auth.users
  for each row execute function public.record_account_history();

create function public.record_class_join_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists(select 1 from auth.users where id=new.student_id and raw_app_meta_data->>'teacher_beta_test_account'='true') then return new; end if;
  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,metadata)
    select new.student_id,'student.class_joined','student',new.student_id::text,
      jsonb_build_object('class_id',c.id,'class_title',left(c.title,120),'teacher_user_id',c.teacher_id,
        'display_name',coalesce(p.display_name,p.username,''))
    from public.teacher_classes c left join public.student_profiles p on p.user_id=new.student_id
    where c.id=new.class_id;
  return new;
end;
$$;
revoke all on function public.record_class_join_history() from public,anon,authenticated;
create trigger class_join_history after insert on public.class_enrollments
  for each row execute function public.record_class_join_history();

-- Recover known account creation times only. Historical sign-in/confirmation
-- timestamps are not reconstructed from mutable last-sign-in fields.
insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,target_email,metadata,created_at)
select u.id,'account.created',u.raw_app_meta_data->>'role',u.id::text,
  case when u.raw_app_meta_data->>'role'='teacher' then u.email end,
  jsonb_build_object('source','account_backfill','display_name',left(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'username',''),120)),u.created_at
from auth.users u
where u.raw_app_meta_data->>'role' in ('teacher','student')
  and coalesce(u.raw_app_meta_data->>'teacher_beta_test_account','false') <> 'true'
  and not exists(select 1 from public.admin_audit_log a where a.action='account.created' and a.target_id=u.id::text);
