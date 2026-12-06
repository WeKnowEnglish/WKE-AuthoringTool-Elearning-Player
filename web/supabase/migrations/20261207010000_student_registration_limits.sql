-- Shared signup quotas use the existing database rather than per-process memory.
-- Keys contain opaque hashes only; no IP addresses, usernames or credentials.
create table public.student_registration_limits (
  bucket_key text primary key,
  attempts integer not null check (attempts > 0),
  expires_at timestamptz not null
);
create index student_registration_limits_expiry on public.student_registration_limits(expires_at);
alter table public.student_registration_limits enable row level security;
revoke all on public.student_registration_limits from public, anon, authenticated;
grant all on public.student_registration_limits to service_role;

create function public.consume_student_registration_limits(p_client_key text, p_username_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hour bigint := floor(extract(epoch from v_now) / 3600);
  v_day bigint := floor(extract(epoch from v_now) / 86400);
  v_client_attempts integer;
  v_username_attempts integer;
begin
  if p_client_key is null or p_username_key is null
    or p_client_key !~ '^[0-9a-f]{24}$' or p_username_key !~ '^[0-9a-f]{24}$' then
    raise exception 'Invalid registration limit key' using errcode = '22023';
  end if;

  delete from public.student_registration_limits where expires_at <= v_now;
  -- Atomic upserts serialize concurrent requests across application instances.
  -- Always acquire client then username, avoiding inconsistent lock ordering.
  insert into public.student_registration_limits as limits(bucket_key, attempts, expires_at)
    values ('client:' || p_client_key || ':' || v_hour, 1, to_timestamp((v_hour + 1) * 3600))
    on conflict (bucket_key) do update set attempts = least(limits.attempts + 1, 11)
    returning attempts into v_client_attempts;
  insert into public.student_registration_limits as limits(bucket_key, attempts, expires_at)
    values ('username:' || p_username_key || ':' || v_day, 1, to_timestamp((v_day + 1) * 86400))
    on conflict (bucket_key) do update set attempts = least(limits.attempts + 1, 4)
    returning attempts into v_username_attempts;
  return v_client_attempts <= 10 and v_username_attempts <= 3;
end;
$$;
revoke all on function public.consume_student_registration_limits(text,text) from public, anon, authenticated;
grant execute on function public.consume_student_registration_limits(text,text) to service_role;
