-- One subscription per account. Only the server writes it, after a verified provider notice.
begin;
create table public.lectio_subscriptions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 provider text not null check (provider in ('stripe','apple')),
 status text not null check (char_length(status) between 1 and 40),
 plan text not null check (plan in ('beta','regular')),
 customer_id text,
 subscription_id text not null,
 current_period_end timestamptz,
 cancel_at_period_end boolean not null default false,
 updated_at timestamptz not null default now(),
 unique (provider,subscription_id)
);
alter table public.lectio_subscriptions enable row level security;
revoke all on public.lectio_subscriptions from public,anon,authenticated;
grant select on public.lectio_subscriptions to authenticated;
grant select,insert,update,delete on public.lectio_subscriptions to service_role;
create policy "Read own subscription" on public.lectio_subscriptions for select to authenticated
 using ((select auth.uid())=user_id);
create policy "Require account ownership" on public.lectio_subscriptions as restrictive for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Require enrolled MFA" on public.lectio_subscriptions as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
create policy "Deny anonymous access" on public.lectio_subscriptions as restrictive for all to anon
 using (false) with check (false);
commit;
