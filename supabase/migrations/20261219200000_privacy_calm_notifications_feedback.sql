-- Lectio: end-to-end encryption, calm notifications, feedback tracking and admin tooling.
-- Requires the three earlier migrations in this folder. Apply once (SQL Editor or linked CLI).
begin;

-- ---------------------------------------------------------------------------
-- 1. End-to-end encryption vault (ciphertext only; the server never sees keys)
-- ---------------------------------------------------------------------------
create table public.lectio_vault (
 user_id uuid primary key references auth.users(id) on delete cascade,
 version smallint not null default 1 check (version=1),
 kdf_salt text not null check (kdf_salt ~ '^[A-Za-z0-9_-]{16,64}$'),
 kdf_iterations integer not null check (kdf_iterations between 100000 and 10000000),
 wrapped_key text not null check (wrapped_key ~ '^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{40,120}$'),
 recovery_salt text not null check (recovery_salt ~ '^[A-Za-z0-9_-]{16,64}$'),
 recovery_iterations integer not null check (recovery_iterations between 10000 and 10000000),
 recovery_wrapped_key text not null check (recovery_wrapped_key ~ '^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{40,120}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.lectio_vault enable row level security;
revoke all on public.lectio_vault from public,anon,authenticated;
grant select,delete on public.lectio_vault to authenticated;
grant insert(user_id,version,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key),
      update(version,kdf_salt,kdf_iterations,wrapped_key,recovery_salt,recovery_iterations,recovery_wrapped_key)
 on public.lectio_vault to authenticated;
create policy "Own vault" on public.lectio_vault for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Require enrolled MFA" on public.lectio_vault as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
create function public.lectio_vault_touch() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.updated_at:=now(); return new; end $$;
revoke execute on function public.lectio_vault_touch() from public,anon,authenticated;
create trigger lectio_vault_touch before update on public.lectio_vault for each row execute function public.lectio_vault_touch();

-- Reading state may now be ciphertext {enc:1,v:1,iv,ct}. Legacy plaintext stays
-- valid until the owner creates a vault; after that only ciphertext is accepted.
alter table public.lectio_account_state drop constraint if exists lectio_account_state_state_check;
alter table public.lectio_account_state add constraint lectio_account_state_state_check check (
 jsonb_typeof(state)='object' and (
  (state->'enc'='1'::jsonb and jsonb_typeof(state->'iv')='string' and jsonb_typeof(state->'ct')='string'
   and char_length(state->>'ct')<=20000000)
  or (
   state ?& array['version','books','entries','sessions','goal','yearGoal']
   and state->'version'='1'::jsonb
   and jsonb_typeof(state->'books')='array'
   and jsonb_typeof(state->'entries')='array'
   and jsonb_typeof(state->'sessions')='array'
   and jsonb_typeof(state->'goal')='number'
   and jsonb_typeof(state->'yearGoal')='number'
  )
 )
);
create function public.lectio_require_encrypted_state() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.lectio_vault v where v.user_id=new.user_id) and not (new.state ? 'enc') then
  raise exception 'Encrypted state required' using errcode='22023';
 end if;
 return new;
end $$;
revoke execute on function public.lectio_require_encrypted_state() from public,anon,authenticated;
create trigger lectio_state_requires_encryption before insert or update of state on public.lectio_account_state
 for each row execute function public.lectio_require_encrypted_state();
grant delete on public.lectio_account_state to authenticated;
create policy "Delete own reading state" on public.lectio_account_state for delete to authenticated
 using ((select auth.uid())=user_id);

-- Lost passphrase AND recovery key: the owner can start over (data is unreadable anyway).
create function public.lectio_reset_vault() returns void language plpgsql security invoker set search_path='' as $$
begin
 if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
 delete from public.lectio_account_state where user_id=(select auth.uid());
 delete from public.lectio_reminders where user_id=(select auth.uid());
 delete from public.lectio_vault where user_id=(select auth.uid());
end $$;
revoke execute on function public.lectio_reset_vault() from public,anon;
grant execute on function public.lectio_reset_vault() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Reminders: encrypted titles, snooze and calendar-aware deferral
-- ---------------------------------------------------------------------------
alter table public.lectio_reminders drop constraint if exists lectio_reminders_title_check;
alter table public.lectio_reminders add constraint lectio_reminders_title_check
 check (char_length(trim(title)) between 1 and 700);
alter table public.lectio_reminders add column snooze_until timestamptz, add column deferred_on date;

create table public.lectio_notification_prefs (
 user_id uuid primary key references auth.users(id) on delete cascade,
 max_per_day smallint not null default 2 check (max_per_day between 1 and 10),
 quiet_start time(0), quiet_end time(0),
 paused_until timestamptz,
 respect_calendar boolean not null default true,
 busy jsonb not null default '[]'::jsonb check (jsonb_typeof(busy)='array' and jsonb_array_length(busy)<=60),
 skip_when_done boolean not null default true,
 adaptive boolean not null default true,
 active_on date,
 ignored_streak smallint not null default 0 check (ignored_streak between 0 and 100),
 sent_on date,
 sent_today smallint not null default 0 check (sent_today between 0 and 100),
 last_prompt_on date,
 updated_at timestamptz not null default now(),
 check ((quiet_start is null)=(quiet_end is null))
);
alter table public.lectio_notification_prefs enable row level security;
revoke all on public.lectio_notification_prefs from public,anon,authenticated;
grant select on public.lectio_notification_prefs to authenticated;
grant insert(user_id,max_per_day,quiet_start,quiet_end,paused_until,respect_calendar,busy,skip_when_done,adaptive,active_on,ignored_streak),
      update(max_per_day,quiet_start,quiet_end,paused_until,respect_calendar,busy,skip_when_done,adaptive,active_on,ignored_streak)
 on public.lectio_notification_prefs to authenticated;
grant select,insert,update on public.lectio_notification_prefs to service_role;
create policy "Own notification preferences" on public.lectio_notification_prefs for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Require enrolled MFA" on public.lectio_notification_prefs as restrictive for all to authenticated
 using ((select lectio_private.session_mfa_ok())) with check ((select lectio_private.session_mfa_ok()));
-- Busy blocks are only [start,end] ISO timestamps (no event titles). Validate the
-- shape on write so the dispatcher can never fail on malformed data.
create function public.lectio_validate_prefs() returns trigger language plpgsql security invoker set search_path='' as $$
declare b jsonb;
begin
 for b in select * from jsonb_array_elements(new.busy) loop
  if jsonb_typeof(b)<>'array' or jsonb_array_length(b)<>2 or (b->>0)::timestamptz>=(b->>1)::timestamptz
     or (b->>1)::timestamptz-(b->>0)::timestamptz>interval '24 hours' then
   raise exception 'Invalid busy block' using errcode='22023';
  end if;
 end loop;
 new.updated_at:=now();
 return new;
end $$;
revoke execute on function public.lectio_validate_prefs() from public,anon,authenticated;
create trigger lectio_prefs_guard before insert or update on public.lectio_notification_prefs
 for each row execute function public.lectio_validate_prefs();

-- The app records "I read today" (a date only) so same-day nudges are skipped.
create function public.lectio_mark_active(p_day date) returns void language plpgsql security invoker set search_path='' as $$
begin
 if (select auth.uid()) is null or p_day is null or p_day<current_date-2 or p_day>current_date+2 then return; end if;
 insert into public.lectio_notification_prefs as p(user_id,active_on,ignored_streak) values((select auth.uid()),p_day,0)
 on conflict(user_id) do update set active_on=greatest(coalesce(p.active_on,excluded.active_on),excluded.active_on),ignored_streak=0;
end $$;
revoke execute on function public.lectio_mark_active(date) from public,anon;
grant execute on function public.lectio_mark_active(date) to authenticated;

-- Dispatcher: one claim per reminder per local day, with calm rules:
--  * skip if the user already read today, during a pause, or over the daily cap;
--  * defer (up to 3 h) during quiet hours or calendar busy blocks instead of interrupting;
--  * back off automatically when nudges are repeatedly ignored;
--  * honour "snooze 1 h" from the notification itself.
drop function if exists public.lectio_claim_due_reminders();
create function public.lectio_claim_due_reminders() returns setof public.lectio_reminders
language plpgsql security invoker set search_path='' as $$
declare
 r public.lectio_reminders;
 p public.lectio_notification_prefs;
 local_ts timestamp; local_day date; local_time time;
 snoozed boolean; blocked boolean; sent integer:=0;
begin
 for r in
  select x.* from public.lectio_reminders x
  where x.active
   and exists(select 1 from public.lectio_push_subscriptions s where s.user_id=x.user_id)
   and (
    (x.snooze_until is not null and x.snooze_until<=now() and x.snooze_until>now()-interval '6 hours')
    or (
     (now() at time zone x.timezone)::date>=x.starts_on
     and (x.ends_on is null or (now() at time zone x.timezone)::date<=x.ends_on)
     and (x.frequency<>'once' or (now() at time zone x.timezone)::date=x.starts_on)
     and (x.frequency<>'weekly' or extract(dow from now() at time zone x.timezone)::smallint=any(x.weekdays))
     and (now() at time zone x.timezone)::time>=x.at_time
     and x.last_sent_date is distinct from (now() at time zone x.timezone)::date
     and (
      (now() at time zone x.timezone)::time-x.at_time<interval '15 minutes'
      or (x.deferred_on=(now() at time zone x.timezone)::date and (now() at time zone x.timezone)::time-x.at_time<interval '3 hours')
     )
    )
   )
  order by x.at_time,x.id
  limit 200
  for update of x skip locked
 loop
  local_ts:=now() at time zone r.timezone; local_day:=local_ts::date; local_time:=local_ts::time;
  snoozed:=r.snooze_until is not null and r.snooze_until<=now();
  select * into p from public.lectio_notification_prefs where user_id=r.user_id for update;

  if p.skip_when_done and p.active_on=local_day then
   update public.lectio_reminders set last_sent_date=local_day,snooze_until=null,deferred_on=null where id=r.id;
   continue;
  end if;
  if p.paused_until is not null and p.paused_until>now() then continue; end if;

  blocked:=false;
  if p.quiet_start is not null then
   if p.quiet_start<=p.quiet_end then blocked:=local_time>=p.quiet_start and local_time<p.quiet_end;
   else blocked:=local_time>=p.quiet_start or local_time<p.quiet_end; end if;
  end if;
  if not blocked and p.respect_calendar then
   blocked:=exists(select 1 from jsonb_array_elements(p.busy) b where (b->>0)::timestamptz<=now() and (b->>1)::timestamptz>now());
  end if;
  if blocked then
   if not snoozed then update public.lectio_reminders set deferred_on=local_day where id=r.id; end if;
   continue;
  end if;

  if p.sent_on=local_day and p.sent_today>=p.max_per_day then
   update public.lectio_reminders set last_sent_date=local_day,snooze_until=null,deferred_on=null where id=r.id;
   continue;
  end if;
  if p.adaptive and not snoozed and (
     (p.ignored_streak>=6 and extract(dow from local_ts)<>extract(dow from r.starts_on))
     or (p.ignored_streak between 3 and 5 and (local_day-date '2000-01-01')%2=1)) then
   update public.lectio_reminders set last_sent_date=local_day,deferred_on=null where id=r.id;
   continue;
  end if;

  update public.lectio_reminders set last_sent_date=local_day,snooze_until=null,deferred_on=null where id=r.id returning * into r;
  insert into public.lectio_notification_prefs as q(user_id,sent_on,sent_today,last_prompt_on) values(r.user_id,local_day,1,local_day)
  on conflict(user_id) do update set
   sent_today=case when q.sent_on=local_day then least(q.sent_today+1,100) else 1 end,
   sent_on=local_day,
   ignored_streak=case when q.last_prompt_on is not null and q.last_prompt_on<local_day
     and (q.active_on is null or q.active_on<q.last_prompt_on) then least(q.ignored_streak+1,100) else q.ignored_streak end,
   last_prompt_on=local_day;
  return next r;
  sent:=sent+1;
  exit when sent>=50;
 end loop;
end $$;
revoke execute on function public.lectio_claim_due_reminders() from public,anon,authenticated;
grant execute on function public.lectio_claim_due_reminders() to service_role;

-- Actions from the notification ("in 1 hour", "not today"); called by the Edge
-- Function only after verifying a signed, expiring token.
create function public.lectio_reminder_action(p_reminder uuid,p_user uuid,p_action text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare tz text;
begin
 select timezone into tz from public.lectio_reminders where id=p_reminder and user_id=p_user;
 if not found then return false; end if;
 if p_action='snooze' then
  update public.lectio_reminders set snooze_until=now()+interval '1 hour' where id=p_reminder and user_id=p_user;
 elsif p_action='skip' then
  insert into public.lectio_notification_prefs as q(user_id,paused_until) values(p_user,((now() at time zone tz)::date+1)::timestamp at time zone tz)
  on conflict(user_id) do update set paused_until=greatest(coalesce(q.paused_until,'-infinity'::timestamptz),excluded.paused_until);
 else return false; end if;
 update public.lectio_notification_prefs set ignored_streak=0 where user_id=p_user;
 return true;
end $$;
revoke execute on function public.lectio_reminder_action(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.lectio_reminder_action(uuid,uuid,text) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Feedback widget (service role only; tracked from /admin)
-- ---------------------------------------------------------------------------
create table public.lectio_feedback (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 user_id uuid references auth.users(id) on delete set null,
 kind text not null check (kind in ('problem','suggestion','comment')),
 message text not null check (char_length(message) between 1 and 5000),
 email text check (email is null or char_length(email)<=254),
 screenshot_path text,
 page_url text check (page_url is null or char_length(page_url)<=500),
 locale text not null default 'es' check (locale in ('es','en')),
 user_agent text check (user_agent is null or char_length(user_agent)<=400),
 viewport text,
 ip_hash text not null,
 status text not null default 'new' check (status in ('new','in_review','resolved','dismissed')),
 admin_notes text check (admin_notes is null or char_length(admin_notes)<=5000),
 notified boolean not null default false
);
create index lectio_feedback_rate_idx on public.lectio_feedback(ip_hash,created_at);
create index lectio_feedback_status_idx on public.lectio_feedback(status,created_at desc);
alter table public.lectio_feedback enable row level security;
revoke all on public.lectio_feedback from public,anon,authenticated;
grant select,insert,update,delete on public.lectio_feedback to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('lectio-feedback','lectio-feedback',false,3145728,array['image/png','image/jpeg','image/webp'])
 on conflict(id) do nothing;

-- ---------------------------------------------------------------------------
-- 4. Admin: account lookup by exact email + audit trail (no access to user data)
-- ---------------------------------------------------------------------------
create table public.lectio_admin_audit (
 id bigint generated always as identity primary key,
 at timestamptz not null default now(),
 admin_email text not null,
 action text not null check (action in ('lookup','password_reset','delete_account','feedback_update')),
 target text
);
alter table public.lectio_admin_audit enable row level security;
revoke all on public.lectio_admin_audit from public,anon,authenticated;
grant select,insert on public.lectio_admin_audit to service_role;

create function public.lectio_admin_find_user(p_email text) returns table(id uuid,email text,created_at timestamptz,last_sign_in_at timestamptz,providers text[],mfa boolean)
language sql stable security definer set search_path='' as $$
 select u.id,u.email::text,u.created_at,u.last_sign_in_at,
  coalesce(array(select jsonb_array_elements_text(coalesce(u.raw_app_meta_data->'providers','[]'::jsonb))),'{}'::text[]),
  exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified')
 from auth.users u where lower(u.email)=lower(trim(p_email)) limit 1;
$$;
revoke execute on function public.lectio_admin_find_user(text) from public,anon,authenticated;
grant execute on function public.lectio_admin_find_user(text) to service_role;
create function public.lectio_admin_user_count() returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from auth.users;
$$;
revoke execute on function public.lectio_admin_user_count() from public,anon,authenticated;
grant execute on function public.lectio_admin_user_count() to service_role;
commit;
