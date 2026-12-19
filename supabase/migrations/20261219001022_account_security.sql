begin;
-- Requires the reading-state and push reminder migrations already in the repository.
create table public.lectio_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9][a-z0-9_.-]{2,29}$')
);
alter table public.lectio_profiles enable row level security;
revoke all on public.lectio_profiles from public,anon,authenticated;
grant select,insert(user_id,username),update(user_id,username) on public.lectio_profiles to authenticated;
grant select on public.lectio_profiles to service_role;
create policy "Own username" on public.lectio_profiles for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- A verified factor protects every private Lectio table, not merely the UI.
-- Use a narrow, current-user-only helper in a non-exposed schema because
-- authenticated users cannot read auth.mfa_factors directly.
create schema if not exists lectio_private;
revoke all on schema lectio_private from public,anon,authenticated;
grant usage on schema lectio_private to authenticated;
create function lectio_private.session_mfa_ok() returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and (
  (select auth.jwt()->>'aal')='aal2'
  or not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified')
 );
$$;
revoke execute on function lectio_private.session_mfa_ok() from public,anon,authenticated;
grant execute on function lectio_private.session_mfa_ok() to authenticated;
create policy "Require enrolled MFA" on public.lectio_account_state as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
create policy "Require enrolled MFA" on public.lectio_reminders as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
create policy "Require enrolled MFA" on public.lectio_push_subscriptions as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
create policy "Require enrolled MFA" on public.lectio_profiles as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));

-- Private, bounded server-side limiter for username login; no anonymous API.
create table public.lectio_username_limits (
 bucket bigint not null,
 key text not null,
 hits integer not null check(hits between 1 and 200),
 primary key(bucket,key)
);
alter table public.lectio_username_limits enable row level security;
revoke all on public.lectio_username_limits from public,anon,authenticated;
grant select,insert,update,delete on public.lectio_username_limits to service_role;
create function public.lectio_username_attempt(p_key text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare
 b bigint:=floor(extract(epoch from now())/300)::bigint;
 n integer;
begin
 if p_key is null or p_key !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into public.lectio_username_limits as l(bucket,key,hits) values(b,'global',1)
 on conflict(bucket,key) do update set hits=l.hits+1 where l.hits<200 returning hits into n;
 if not found then return false; end if;
 delete from public.lectio_username_limits where bucket<b-2;
 insert into public.lectio_username_limits as l(bucket,key,hits) values(b,p_key,1)
 on conflict(bucket,key) do update set hits=l.hits+1 where l.hits<10 returning hits into n;
 return found;
end $$;
revoke execute on function public.lectio_username_attempt(text) from public,anon,authenticated;
grant execute on function public.lectio_username_attempt(text) to service_role;
commit;
