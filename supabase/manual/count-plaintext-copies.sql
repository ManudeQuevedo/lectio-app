-- Read-only. Counts what may still be stored unencrypted. Returns numbers, never content.
select 'accounts with a readable workspace' as copy, count(*) as total
  from public.lectio_account_state where not coalesce(state ? 'ct', false)
union all
select 'readable reminder titles', count(*)
  from public.lectio_reminders where title not like 'enc:v1:%'
union all
select 'readable archived workspaces', count(*)
  from public.lectio_vault_archive where state is not null and not (state ? 'ct');
