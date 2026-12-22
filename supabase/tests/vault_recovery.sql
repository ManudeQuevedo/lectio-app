-- Run as postgres after 20261222120000_vault_recovery.sql. Creates two throwaway
-- accounts and rolls everything back.
begin;
do $$
declare
 a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); req uuid; denied integer := 0; stmt text;
 k text := repeat('A',16)||'.'||repeat('B',64);
 snap jsonb := jsonb_build_object('enc',1,'v',1,'iv',repeat('a',16),'ct',repeat('b',40));
 other jsonb := jsonb_build_object('enc',1,'v',1,'iv',repeat('c',16),'ct',repeat('d',40));
begin
 insert into auth.users(id,email) values (a,'a-'||a||'@example.invalid'),(b,'b-'||b||'@example.invalid');
 if public.lectio_request_vault_reset(a)<>'no_vault' then raise exception 'request without vault'; end if;
 insert into public.lectio_vault(user_id,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key)
  select u,repeat('s',22),600000,k,repeat('r',22),100000,k from unnest(array[a,b]) u;
 insert into public.lectio_account_state(user_id,state) values (a,snap),(b,snap);
 insert into public.lectio_reminders(user_id,title,at_time,frequency,starts_on,timezone)
  values (a,'enc:v1:'||repeat('i',16)||'.'||repeat('t',30),'09:00','daily',current_date,'America/Mexico_City');

 -- A browser session can neither delete a vault nor reach any recovery function or table.
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal2')::text,true);
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 foreach stmt in array array[
  'delete from public.lectio_vault',
  format('select public.lectio_request_vault_reset(%L)',a),
  format('select public.lectio_execute_vault_reset(%L)',a),
  format('select public.lectio_restore_vault(%L)',a),
  format('select public.lectio_archive_vault(%L)',a),
  'select * from public.lectio_admin_list_users(10,0)',
  'select * from public.lectio_vault_resets',
  'select * from public.lectio_vault_archive'] loop
  begin execute stmt; exception when insufficient_privilege then denied := denied+1; end;
 end loop;
 reset role;
 if denied<>8 then raise exception 'browser role reached recovery (% of 8 denied)',denied; end if;

 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'executed without request'; end if;
 if public.lectio_request_vault_reset(a)<>'ok' then raise exception 'request failed'; end if;
 if public.lectio_request_vault_reset(a)<>'exists' then raise exception 'duplicate request'; end if;
 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'executed without approval'; end if;
 select id into req from public.lectio_vault_resets where user_id=a and status='requested';
 if public.lectio_decide_vault_reset(req,'approve')<>a then raise exception 'approve failed'; end if;
 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'executed during waiting period'; end if;
 if not public.lectio_cancel_vault_reset(a) then raise exception 'cancel failed'; end if;
 update public.lectio_vault_resets set available_at=now()-interval '1 hour' where id=req;
 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'executed cancelled request'; end if;

 if public.lectio_request_vault_reset(a)<>'ok' then raise exception 'second request'; end if;
 select id into req from public.lectio_vault_resets where user_id=a and status='requested';
 perform public.lectio_decide_vault_reset(req,'approve');
 update public.lectio_vault_resets set available_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=req;
 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'executed expired approval'; end if;

 if public.lectio_request_vault_reset(a)<>'ok' then raise exception 'third request'; end if;
 select id into req from public.lectio_vault_resets where user_id=a and status='requested';
 perform public.lectio_decide_vault_reset(req,'approve');
 update public.lectio_vault_resets set available_at=now()-interval '1 minute' where id=req;
 if public.lectio_execute_vault_reset(b)<>'not_ready' then raise exception 'approval used by another account'; end if;
 if public.lectio_execute_vault_reset(a)<>'ok' then raise exception 'execute failed'; end if;
 if public.lectio_execute_vault_reset(a)<>'not_ready' then raise exception 'approval replayed'; end if;
 if exists(select 1 from public.lectio_vault where user_id=a) or exists(select 1 from public.lectio_account_state where user_id=a)
  or exists(select 1 from public.lectio_reminders where user_id=a) then raise exception 'data left behind'; end if;
 if not exists(select 1 from public.lectio_vault where user_id=b) or not exists(select 1 from public.lectio_account_state where user_id=b)
  then raise exception 'other account touched'; end if;

 -- New vault after the reset, then restore the old one; the new one is archived, not lost.
 insert into public.lectio_vault(user_id,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key)
  values (a,repeat('n',22),600000,k,repeat('m',22),100000,k);
 insert into public.lectio_account_state(user_id,state) values (a,other);
 if public.lectio_restore_vault(a)<>'ok' then raise exception 'restore failed'; end if;
 if (select kdf_salt from public.lectio_vault where user_id=a)<>repeat('s',22) then raise exception 'old vault not restored'; end if;
 if (select state from public.lectio_account_state where user_id=a)<>snap then raise exception 'old state not restored'; end if;
 if (select count(*) from public.lectio_reminders where user_id=a)<>1 then raise exception 'reminder not restored'; end if;
 if (select count(*) from public.lectio_vault_archive where user_id=a and restored_at is null)<>1 then raise exception 'replaced vault not archived'; end if;

 if public.lectio_request_vault_reset(a)<>'limited' then raise exception 'weekly limit'; end if;
 update public.lectio_vault_archive set purge_after=now()-interval '1 second' where user_id=a;
 if public.lectio_restore_vault(a)<>'no_archive' then raise exception 'restored expired archive'; end if;
 perform public.lectio_purge_vault_archives();
 if exists(select 1 from public.lectio_vault_archive where user_id=a) then raise exception 'archive not purged'; end if;
 if (select count(*) from public.lectio_admin_list_users(100,0) l where l.id in (a,b) and l.has_vault)<>2 then raise exception 'admin list'; end if;
 insert into public.lectio_admin_audit(admin_email,action,target) values ('t@example.invalid','beta_invited','x'),('t@example.invalid','vault_restore','x');
 delete from auth.users where id in (a,b);
 if exists(select 1 from public.lectio_vault_resets where user_id in (a,b)) then raise exception 'no cascade'; end if;
 raise notice 'PASS: vault recovery';
end $$;
rollback;
