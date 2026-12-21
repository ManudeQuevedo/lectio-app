-- Let a person ask for a new confirmation email after 10 minutes instead of 24 hours.
-- Same response shape and the same per-IP / global limits as before; only the
-- "pending request may be refreshed" window changes. A refresh rotates the token,
-- so the previous link stops working.
create or replace function public.melior_beta_reserve(p_email text,p_language text,p_token_hash text,p_ip_key text)
returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 -- 5 per trusted IP/hour, 100 globally/hour; serialized atomic counters.
 insert into public.melior_beta_limits as l(key,window_start,count) values ('ip:'||p_ip_key,now(),1)
 on conflict(key) do update set count=case when l.window_start < now()-interval '1 hour' then 1 else least(l.count+1,6) end,
 window_start=case when l.window_start < now()-interval '1 hour' then now() else l.window_start end
 returning count into n;
 if n>5 then return false; end if;
 insert into public.melior_beta_limits as l(key,window_start,count) values ('global',now(),1)
 on conflict(key) do update set count=case when l.window_start < now()-interval '1 hour' then 1 else least(l.count+1,101) end,
 window_start=case when l.window_start < now()-interval '1 hour' then now() else l.window_start end
 returning count into n;
 if n>100 then return false; end if;
 insert into public.melior_beta_requests as r(email,language,token_hash,expires_at) values(p_email,p_language,p_token_hash,now()+interval '24 hours')
 on conflict(email) do update set token_hash=excluded.token_hash, language=excluded.language, sent_at=now(), expires_at=excluded.expires_at
 where r.status='pending' and r.sent_at < now()-interval '10 minutes';
 return found;
end $$;
revoke all on function public.melior_beta_reserve(text,text,text,text) from public, anon, authenticated;
grant execute on function public.melior_beta_reserve(text,text,text,text) to service_role;
