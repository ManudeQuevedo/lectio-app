-- Preserve all existing account data. Enforce the authenticated JWT owner even
-- if a permissive policy is later accidentally added. Do not disable MFA guards.
begin;
alter table public.lectio_account_state enable row level security;
revoke all on public.lectio_account_state from public, anon;
grant select, insert, update on public.lectio_account_state to authenticated;
revoke delete, truncate, references, trigger on public.lectio_account_state from authenticated;

drop policy if exists "Read own reading state" on public.lectio_account_state;
create policy "Read own reading state" on public.lectio_account_state for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Initialize own reading state" on public.lectio_account_state;
create policy "Initialize own reading state" on public.lectio_account_state for insert to authenticated
  with check ((select auth.uid()) = user_id and revision = 0);
drop policy if exists "Update own reading state" on public.lectio_account_state;
create policy "Update own reading state" on public.lectio_account_state for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Keep this usable for earlier installations where optional features have not
-- yet been migrated. On a complete installation all four tables are protected.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['lectio_account_state','lectio_reminders','lectio_push_subscriptions','lectio_profiles']
  loop
    if to_regclass(format('public.%I',table_name)) is null then continue; end if;
    execute format('alter table public.%I enable row level security',table_name);
    execute format('revoke all on public.%I from public, anon',table_name);
    execute format('drop policy if exists "Require account ownership" on public.%I',table_name);
    execute format('create policy "Require account ownership" on public.%I as restrictive for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',table_name);
    -- Deny anonymous access even if another policy or grant is added later.
    execute format('drop policy if exists "Deny anonymous access" on public.%I',table_name);
    execute format('create policy "Deny anonymous access" on public.%I as restrictive for all to anon using (false) with check (false)',table_name);
  end loop;
end $$;

-- The username rate limiter is server-only.
do $$
begin
  if to_regclass('public.lectio_username_limits') is not null then
    alter table public.lectio_username_limits enable row level security;
    revoke all on public.lectio_username_limits from public, anon, authenticated;
  end if;
end $$;
commit;
