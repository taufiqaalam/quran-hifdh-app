-- Server-only, atomic quota for paid transcription. Apply before deploying the API.
begin;
create table if not exists public.transcription_quota (
  scope text not null,
  window_start timestamptz not null,
  requests integer not null default 0 check (requests >= 0),
  primary key (scope, window_start)
);
alter table public.transcription_quota enable row level security;
revoke all on public.transcription_quota from public, anon, authenticated;
create or replace function public.reserve_transcription_quota(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  day_start timestamptz := date_trunc('day', now(), 'UTC');
  minute_start timestamptz := date_trunc('minute', now(), 'UTC');
  daily_scope text := 'user-day:' || p_user::text;
  minute_scope text := 'user-minute:' || p_user::text;
  global_count integer;
  user_count integer;
  minute_count integer;
begin
  if p_user is null then return false; end if;
  -- All callers lock the same daily global row first, avoiding quota races.
  insert into public.transcription_quota(scope, window_start)
    values ('global-day', day_start) on conflict do nothing;
  select requests into global_count from public.transcription_quota
    where scope = 'global-day' and window_start = day_start for update;
  if global_count >= 300 then return false; end if;

  insert into public.transcription_quota(scope, window_start)
    values (daily_scope, day_start), (minute_scope, minute_start) on conflict do nothing;
  select requests into user_count from public.transcription_quota
    where scope = daily_scope and window_start = day_start for update;
  select requests into minute_count from public.transcription_quota
    where scope = minute_scope and window_start = minute_start for update;
  if user_count >= 30 or minute_count >= 5 then return false; end if;

  update public.transcription_quota set requests = requests + 1
    where (scope = 'global-day' and window_start = day_start)
       or (scope = daily_scope and window_start = day_start)
       or (scope = minute_scope and window_start = minute_start);
  return true;
end;
$$;
revoke all on function public.reserve_transcription_quota(uuid) from public, anon, authenticated;
grant execute on function public.reserve_transcription_quota(uuid) to service_role;
commit;
-- Arrange periodic privileged deletion of expired rows (e.g. older than 7 days).
