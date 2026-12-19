-- Lectio MVP: atomic, account-owned reading-state snapshots (no cross-user access).
begin;
create table public.lectio_account_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (
    jsonb_typeof(state) = 'object'
    and state ?& array['version','books','entries','sessions','goal','yearGoal']
    and state->'version' = '1'::jsonb
    and jsonb_typeof(state->'books') = 'array'
    and jsonb_typeof(state->'entries') = 'array'
    and jsonb_typeof(state->'sessions') = 'array'
    and jsonb_typeof(state->'goal') = 'number'
    and jsonb_typeof(state->'yearGoal') = 'number'
  ),
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.lectio_account_state enable row level security;
revoke all on public.lectio_account_state from anon, authenticated;
grant select, insert, update on public.lectio_account_state to authenticated;

create policy "Read own reading state" on public.lectio_account_state
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Initialize own reading state" on public.lectio_account_state
  for insert to authenticated
  with check ((select auth.uid()) = user_id and revision = 0);
create policy "Update own reading state" on public.lectio_account_state
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.lectio_state_revision() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.lectio_state_revision() from public, anon, authenticated;
create trigger lectio_state_revision_before_update
  before update on public.lectio_account_state
  for each row execute function public.lectio_state_revision();
commit;
