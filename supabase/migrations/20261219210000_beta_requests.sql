-- Server-only invitation queue. No access for anonymous or authenticated clients.
create table if not exists public.melior_beta_requests (
 email text primary key check (length(email) <= 254 and email = lower(email)),
 language text not null check (language in ('en','es')),
 token_hash text not null,
 status text not null default 'pending' check (status in ('pending','verified','inviting','invited')),
 created_at timestamptz not null default now(),
 sent_at timestamptz not null default now(),
 expires_at timestamptz not null,
 verified_at timestamptz,
 invited_at timestamptz
);
alter table public.melior_beta_requests enable row level security;
revoke all on public.melior_beta_requests from anon, authenticated, public;
grant select, insert, update, delete on public.melior_beta_requests to service_role;
create table if not exists public.melior_beta_limits (
 key text primary key, window_start timestamptz not null, count integer not null
);
alter table public.melior_beta_limits enable row level security;
revoke all on public.melior_beta_limits from anon, authenticated, public;
grant select, insert, update, delete on public.melior_beta_limits to service_role;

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
 where r.status='pending' and r.sent_at < now()-interval '24 hours';
 return found;
end $$;
revoke all on function public.melior_beta_reserve(text,text,text,text) from public, anon, authenticated;
grant execute on function public.melior_beta_reserve(text,text,text,text) to service_role;
create or replace function public.melior_beta_verify(p_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update public.melior_beta_requests set status='verified',verified_at=now(),token_hash=''
 where token_hash=p_hash and status='pending' and expires_at>now();
 return found;
end $$;
revoke all on function public.melior_beta_verify(text) from public, anon, authenticated;
grant execute on function public.melior_beta_verify(text) to service_role;
create index if not exists melior_beta_token_idx on public.melior_beta_requests(token_hash) where status='pending';
