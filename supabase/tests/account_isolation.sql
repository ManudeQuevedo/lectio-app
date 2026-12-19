-- Run in the SQL editor as postgres after the isolation migration.
-- Requires two existing account-state rows. Does not display IDs or contents.
-- All operations roll back; no permanent account data changes.
begin;
do $$
declare
  owner_a uuid;
  owner_b uuid;
  seen integer;
  changed integer;
  denied boolean := false;
begin
  select user_id into owner_a from public.lectio_account_state order by user_id limit 1;
  select user_id into owner_b from public.lectio_account_state where user_id <> owner_a order by user_id limit 1;
  if owner_a is null or owner_b is null then
    raise exception 'Create two separate test accounts with initialized dashboards first';
  end if;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'role','authenticated','aal','aal2')::text,true);
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  set local role authenticated;
  select count(*) into seen from public.lectio_account_state;
  if seen <> 1 then raise exception 'Account A must see exactly its own row'; end if;
  if exists(select 1 from public.lectio_account_state where user_id=owner_b) then
    raise exception 'Account A can read B';
  end if;
  update public.lectio_account_state set state=state where user_id=owner_b;
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Account A can modify B'; end if;
  begin
    insert into public.lectio_account_state(user_id,state)
      values(owner_b,'{"version":1,"books":[],"entries":[],"sessions":[],"goal":15,"yearGoal":12}'::jsonb);
  exception when insufficient_privilege then denied := true;
  end;
  if not denied then raise exception 'Account A can insert for B'; end if;
  reset role;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_b,'role','authenticated','aal','aal2')::text,true);
  perform set_config('request.jwt.claim.sub',owner_b::text,true);
  set local role authenticated;
  select count(*) into seen from public.lectio_account_state;
  if seen <> 1 or exists(select 1 from public.lectio_account_state where user_id=owner_a) then
    raise exception 'Account B isolation failed';
  end if;
  reset role;
  raise notice 'PASS: A and B isolated; cross-account writes rejected.';
end $$;
rollback;
