begin;
create table public.lectio_reminders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 1 and 100),
 at_time time(0) not null check (extract(second from at_time)=0 and at_time < time '24:00'),
 frequency text not null check (frequency in ('once','daily','weekly')),
 weekdays smallint[] not null default '{}' check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[] and array_position(weekdays,null) is null),
 starts_on date not null,
 ends_on date,
 timezone text not null check (char_length(timezone) between 1 and 100),
 active boolean not null default true,
 last_sent_date date,
 created_at timestamptz not null default now(),
 check (ends_on is null or ends_on >= starts_on),
 check ((frequency='weekly' and cardinality(weekdays) between 1 and 7) or (frequency<>'weekly' and cardinality(weekdays)=0)),
 unique nulls not distinct (user_id,title,at_time,frequency,weekdays,starts_on,ends_on,timezone)
);
create index lectio_reminders_user_idx on public.lectio_reminders (user_id);
create table public.lectio_push_subscriptions (
 endpoint text primary key check (char_length(endpoint) between 20 and 2048 and endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/[^[:space:]#]+$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
 auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
 created_at timestamptz not null default now()
);
create index lectio_push_user_idx on public.lectio_push_subscriptions(user_id);
alter table public.lectio_reminders enable row level security;
alter table public.lectio_push_subscriptions enable row level security;
revoke all on public.lectio_reminders,public.lectio_push_subscriptions from public,anon,authenticated;
grant select,delete on public.lectio_reminders,public.lectio_push_subscriptions to authenticated;
grant insert(user_id,title,at_time,frequency,weekdays,starts_on,ends_on,timezone,active),update(title,at_time,frequency,weekdays,starts_on,ends_on,timezone,active) on public.lectio_reminders to authenticated;
grant insert(user_id,endpoint,p256dh,auth),update(user_id,endpoint,p256dh,auth) on public.lectio_push_subscriptions to authenticated;
grant select,update on public.lectio_reminders to service_role;
grant select,delete on public.lectio_push_subscriptions to service_role;
create policy "Own reminders" on public.lectio_reminders for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Own devices" on public.lectio_push_subscriptions for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
-- Bound the number of records per account; serialize concurrent inserts.
create function public.lectio_validate_reminder() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=new.timezone) then raise exception 'Invalid time zone'; end if;
 if tg_op='INSERT' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,1));
  if (select count(*) from public.lectio_reminders where user_id=new.user_id)>=30 then raise exception 'Reminder limit reached'; end if;
 end if;
 return new;
end $$;
create trigger lectio_reminder_guard before insert or update of timezone on public.lectio_reminders for each row execute function public.lectio_validate_reminder();
create function public.lectio_validate_device() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,2));
 if not exists(select 1 from public.lectio_push_subscriptions where endpoint=new.endpoint and user_id=new.user_id) and (select count(*) from public.lectio_push_subscriptions where user_id=new.user_id)>=10 then raise exception 'Device limit reached'; end if;
 return new;
end $$;
create trigger lectio_device_guard before insert on public.lectio_push_subscriptions for each row execute function public.lectio_validate_device();
revoke execute on function public.lectio_validate_reminder(),public.lectio_validate_device() from public,anon,authenticated;
-- Claims exactly once per local date; concurrent workers cannot duplicate a claim.
create function public.lectio_claim_due_reminders() returns setof public.lectio_reminders
language sql security invoker set search_path='' as $$
 with due as (
  select r.id,(now() at time zone r.timezone)::date as local_day
  from public.lectio_reminders r
  where r.active and (now() at time zone r.timezone)::date>=r.starts_on
    and (r.ends_on is null or (now() at time zone r.timezone)::date<=r.ends_on)
    and (r.frequency<>'once' or (now() at time zone r.timezone)::date=r.starts_on)
    and (r.frequency<>'weekly' or extract(dow from now() at time zone r.timezone)::smallint=any(r.weekdays))
    and (now() at time zone r.timezone)::time>=r.at_time
    and (now() at time zone r.timezone)::time-r.at_time<interval '15 minutes'
    and r.last_sent_date is distinct from (now() at time zone r.timezone)::date
    and exists(select 1 from public.lectio_push_subscriptions s where s.user_id=r.user_id)
  order by r.at_time,r.id limit 20 for update of r skip locked
 )
 update public.lectio_reminders r set last_sent_date=due.local_day
 from due where r.id=due.id returning r.*;
$$;
revoke execute on function public.lectio_claim_due_reminders() from public,anon,authenticated;
grant execute on function public.lectio_claim_due_reminders() to service_role;
commit;
