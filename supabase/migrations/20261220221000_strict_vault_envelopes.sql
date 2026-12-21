-- Protect all new snapshot writes, while preserving existing plaintext rows
-- so their owners can migrate them in the upgraded client using their own key.
-- Apply only after the client requiring an unlocked vault is deployed.
-- Existing rows remain readable by the owner; never remove them automatically.
begin;

alter table public.lectio_account_state
 add constraint lectio_account_state_strict_ciphertext check (
  coalesce(
   jsonb_typeof(state) = 'object' and
   state ?& array['enc','v','iv','ct'] and
   (state - array['enc','v','iv','ct']) = '{}'::jsonb and
   state->'enc' = '1'::jsonb and state->'v' = '1'::jsonb and
   jsonb_typeof(state->'iv') = 'string' and
   jsonb_typeof(state->'ct') = 'string' and
   (state->>'iv') ~ '^[A-Za-z0-9_-]{16}$' and
   char_length(state->>'ct') between 22 and 20000000 and
   (state->>'ct') ~ '^[A-Za-z0-9_-]+$' and
   octet_length(state::text) <= 20000100,
   false)
 ) not valid;

create or replace function public.lectio_require_encrypted_state()
 returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.lectio_vault v where v.user_id=new.user_id) then
  raise exception 'Encryption vault required' using errcode='22023';
 end if;
 return new;
end $$;
drop trigger if exists lectio_state_requires_encryption on public.lectio_account_state;
create trigger lectio_state_requires_encryption before insert or update of state on public.lectio_account_state
 for each row execute function public.lectio_require_encrypted_state();
revoke execute on function public.lectio_require_encrypted_state() from public,anon,authenticated;
commit;

-- After client migration, inspect only aggregate count of unvalidated rows,
-- never personal contents. Do not validate until all owners have migrated.
-- alter table public.lectio_account_state validate constraint lectio_account_state_strict_ciphertext;
