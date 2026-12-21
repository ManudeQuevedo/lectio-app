begin;
-- Event triggers cannot be called as normal functions; remove unnecessary browser ACLs.
revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
-- Existing plaintext titles are retained until their owners unlock their vault.
-- Do not block scheduler updates of last_sent_date in the meantime.
create function public.lectio_require_private_reminder() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.title !~ '^enc:v1:[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,650}$' or
    not exists(select 1 from public.lectio_vault where user_id=new.user_id) then
  raise exception 'Encrypted reminder required' using errcode='22023';
 end if;
 return new;
end $$;
create trigger lectio_reminder_private before insert or update of title on public.lectio_reminders
for each row execute function public.lectio_require_private_reminder();
revoke execute on function public.lectio_require_private_reminder() from public,anon,authenticated;
commit;
