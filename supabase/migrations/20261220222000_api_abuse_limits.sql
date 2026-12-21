begin;
-- Atomic, bounded rate buckets, inaccessible to browser roles.
create table public.lectio_api_limits (
  scope text not null,
  key text not null check(key ~ '^[a-f0-9]{64}$'),
  bucket bigint not null,
  hits integer not null check(hits between 1 and 201),
  primary key(scope,key,bucket)
);
alter table public.lectio_api_limits enable row level security;
revoke all on public.lectio_api_limits from public,anon,authenticated;
grant select,insert,update,delete on public.lectio_api_limits to service_role;
create index lectio_api_limits_bucket on public.lectio_api_limits(scope,bucket);
create function public.lectio_reserve_api_limit(p_scope text,p_key text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare seconds integer; cap integer; b bigint; n integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' then return false; end if;
  case p_scope
    when 'username_ip' then seconds:=300; cap:=30;
    when 'username_pair' then seconds:=300; cap:=10;
    when 'feedback_ip' then seconds:=3600; cap:=12;
    when 'feedback_send_ip' then seconds:=3600; cap:=5;
    when 'feedback_send_global' then seconds:=3600; cap:=100;
    else return false;
  end case;
  b:=floor(extract(epoch from now())/seconds)::bigint;
  -- Old buckets are pruned on requests with the same scope.
  delete from public.lectio_api_limits where scope=p_scope and bucket<b-2;
  insert into public.lectio_api_limits as l(scope,key,bucket,hits)
  values(p_scope,p_key,b,1)
  on conflict(scope,key,bucket) do update set hits=l.hits+1 where l.hits<cap
  returning hits into n;
  return found;
end $$;
revoke all on function public.lectio_reserve_api_limit(text,text) from public,anon,authenticated;
grant execute on function public.lectio_reserve_api_limit(text,text) to service_role;
commit;
