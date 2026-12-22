-- Vault recovery: owner-executed, admin-approved reset with a 48 h waiting period,
-- a 30-day encrypted archive, and a server-only account list for the admin console.
-- Requires the earlier migrations in this folder. Nobody here can read user content.
begin;

-- Fix: the earlier rule used {22,650}; Postgres caps repetitions at 255, so every
-- encrypted reminder insert failed with "invalid repetition count".
create or replace function public.lectio_require_private_reminder() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.title !~ '^enc:v1:[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$' or
    char_length(split_part(new.title,'.',2)) not between 22 and 650 or
    not exists(select 1 from public.lectio_vault where user_id=new.user_id) then
  raise exception 'Encrypted reminder required' using errcode='22023';
 end if;
 return new;
end $$;

create table public.lectio_vault_resets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'requested'
  check (status in ('requested','approved','cancelled','rejected','completed','expired')),
 requested_at timestamptz not null default now(),
 approved_at timestamptz,
 available_at timestamptz,
 expires_at timestamptz,
 closed_at timestamptz,
 check (status<>'approved' or (approved_at is not null and available_at is not null and expires_at>available_at))
);
create unique index lectio_vault_resets_open on public.lectio_vault_resets(user_id) where status in ('requested','approved');
create index lectio_vault_resets_user on public.lectio_vault_resets(user_id,requested_at desc);

-- Ciphertext exactly as it was stored. Useful only to someone who finds the old passphrase or key.
create table public.lectio_vault_archive (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 vault jsonb not null,
 state jsonb,
 reminders jsonb not null default '[]'::jsonb,
 archived_at timestamptz not null default now(),
 purge_after timestamptz not null default now()+interval '30 days',
 restored_at timestamptz
);
create index lectio_vault_archive_user on public.lectio_vault_archive(user_id,archived_at desc);

alter table public.lectio_vault_resets enable row level security;
alter table public.lectio_vault_archive enable row level security;
revoke all on public.lectio_vault_resets,public.lectio_vault_archive from public,anon,authenticated;
grant select on public.lectio_vault_resets,public.lectio_vault_archive to service_role;

-- A signed-in browser can no longer destroy a vault on its own.
drop function if exists public.lectio_reset_vault();
revoke delete on public.lectio_vault from authenticated;

create function public.lectio_purge_vault_archives() returns void
language sql security definer set search_path='' as $$
 delete from public.lectio_vault_archive where purge_after<=now();
$$;

create function public.lectio_request_vault_reset(p_user uuid) returns text
language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text,3));
 perform public.lectio_purge_vault_archives();
 update public.lectio_vault_resets set status='expired',closed_at=now()
  where user_id=p_user and status='approved' and expires_at<=now();
 if not exists(select 1 from public.lectio_vault where user_id=p_user) then return 'no_vault'; end if;
 if exists(select 1 from public.lectio_vault_resets where user_id=p_user and status in ('requested','approved')) then return 'exists'; end if;
 if (select count(*) from public.lectio_vault_resets where user_id=p_user and requested_at>now()-interval '7 days')>=3 then return 'limited'; end if;
 insert into public.lectio_vault_resets(user_id) values(p_user);
 return 'ok';
end $$;

create function public.lectio_cancel_vault_reset(p_user uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 update public.lectio_vault_resets set status='cancelled',closed_at=now()
  where user_id=p_user and status in ('requested','approved');
 return found;
end $$;

-- approve: requested -> approved. reject: any open request. unapprove: the notice email failed.
create function public.lectio_decide_vault_reset(p_id uuid,p_action text) returns uuid
language plpgsql security definer set search_path='' as $$
declare owner uuid;
begin
 if p_action='approve' then
  update public.lectio_vault_resets
   set status='approved',approved_at=now(),available_at=now()+interval '48 hours',expires_at=now()+interval '9 days'
   where id=p_id and status='requested' returning user_id into owner;
 elsif p_action='unapprove' then
  update public.lectio_vault_resets set status='requested',approved_at=null,available_at=null,expires_at=null
   where id=p_id and status='approved' returning user_id into owner;
 elsif p_action='reject' then
  update public.lectio_vault_resets set status='rejected',closed_at=now()
   where id=p_id and status in ('requested','approved') returning user_id into owner;
 end if;
 return owner;
end $$;

-- Internal: move the current vault, snapshot and reminders into the archive.
create function public.lectio_archive_vault(p_user uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 insert into public.lectio_vault_archive(user_id,vault,state,reminders)
 select v.user_id,to_jsonb(v),
  (select to_jsonb(s) from public.lectio_account_state s where s.user_id=p_user),
  coalesce((select jsonb_agg(to_jsonb(r)) from public.lectio_reminders r where r.user_id=p_user),'[]'::jsonb)
 from public.lectio_vault v where v.user_id=p_user;
 delete from public.lectio_account_state where user_id=p_user;
 delete from public.lectio_reminders where user_id=p_user;
 delete from public.lectio_vault where user_id=p_user;
end $$;

create function public.lectio_execute_vault_reset(p_user uuid) returns text
language plpgsql security definer set search_path='' as $$
declare request uuid;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text,3));
 select id into request from public.lectio_vault_resets
  where user_id=p_user and status='approved' and available_at<=now() and expires_at>now()
  for update;
 if request is null then return 'not_ready'; end if;
 perform public.lectio_archive_vault(p_user);
 update public.lectio_vault_resets set status='completed',closed_at=now() where id=request;
 return 'ok';
end $$;

-- Puts the latest archived vault back. Whatever replaced it is archived first, so this is reversible.
create function public.lectio_restore_vault(p_user uuid) returns text
language plpgsql security definer set search_path='' as $$
declare a public.lectio_vault_archive;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text,3));
 select * into a from public.lectio_vault_archive
  where user_id=p_user and restored_at is null and purge_after>now()
  order by archived_at desc,id desc limit 1 for update;
 if a.id is null then return 'no_archive'; end if;
 perform public.lectio_archive_vault(p_user);
 insert into public.lectio_vault select * from jsonb_populate_record(null::public.lectio_vault,a.vault);
 -- Legacy plaintext rows cannot be written again; they stay in the archive.
 if a.state is not null and a.state->'state' ? 'enc' then
  insert into public.lectio_account_state select * from jsonb_populate_record(null::public.lectio_account_state,a.state);
 end if;
 insert into public.lectio_reminders
  select * from jsonb_populate_recordset(null::public.lectio_reminders,a.reminders) r where r.title like 'enc:v1:%';
 update public.lectio_vault_archive set restored_at=now() where id=a.id;
 update public.lectio_vault_resets set status='cancelled',closed_at=now() where user_id=p_user and status in ('requested','approved');
 return 'ok';
end $$;

-- Account metadata only: never state, reminders or key material.
create function public.lectio_admin_list_users(p_limit integer,p_offset integer)
returns table(id uuid,email text,created_at timestamptz,last_sign_in_at timestamptz,last_saved_at timestamptz,
 mfa boolean,has_vault boolean,reset_id uuid,reset_status text,reset_requested_at timestamptz,reset_available_at timestamptz,restorable boolean)
language sql stable security definer set search_path='' as $$
 select u.id,u.email::text,u.created_at,u.last_sign_in_at,s.updated_at,
  exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified'),
  exists(select 1 from public.lectio_vault v where v.user_id=u.id),
  r.id,r.status,r.requested_at,r.available_at,
  exists(select 1 from public.lectio_vault_archive a where a.user_id=u.id and a.restored_at is null and a.purge_after>now())
 from auth.users u
 left join public.lectio_account_state s on s.user_id=u.id
 left join public.lectio_vault_resets r on r.user_id=u.id and r.status in ('requested','approved') and (r.status='requested' or r.expires_at>now())
 order by (r.id is null),greatest(coalesce(s.updated_at,u.created_at),coalesce(u.last_sign_in_at,u.created_at)) desc,u.id
 limit least(greatest(coalesce(p_limit,25),1),100) offset greatest(coalesce(p_offset,0),0);
$$;

create function public.lectio_admin_active_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(*) from public.lectio_account_state where updated_at>now()-interval '7 days';
$$;

revoke execute on function public.lectio_purge_vault_archives(),public.lectio_request_vault_reset(uuid),
 public.lectio_cancel_vault_reset(uuid),public.lectio_decide_vault_reset(uuid,text),public.lectio_archive_vault(uuid),
 public.lectio_execute_vault_reset(uuid),public.lectio_restore_vault(uuid),
 public.lectio_admin_list_users(integer,integer),public.lectio_admin_active_count() from public,anon,authenticated;
grant execute on function public.lectio_purge_vault_archives(),public.lectio_request_vault_reset(uuid),
 public.lectio_cancel_vault_reset(uuid),public.lectio_decide_vault_reset(uuid,text),
 public.lectio_execute_vault_reset(uuid),public.lectio_restore_vault(uuid),
 public.lectio_admin_list_users(integer,integer),public.lectio_admin_active_count() to service_role;

-- Also allows the beta actions, which the earlier constraint silently rejected.
alter table public.lectio_admin_audit drop constraint if exists lectio_admin_audit_action_check;
alter table public.lectio_admin_audit add constraint lectio_admin_audit_action_check check (action in (
 'lookup','password_reset','delete_account','feedback_update',
 'beta_followup_blocked','beta_rejected','beta_invited','beta_invite_review',
 'list_users','vault_reset_approve','vault_reset_reject','vault_restore'));

-- Daily purge where pg_cron is installed; requests and the admin list also purge.
do $$
begin
 if exists(select 1 from pg_catalog.pg_extension where extname='pg_cron') then
  perform cron.schedule('lectio-purge-vault-archives','17 3 * * *','select public.lectio_purge_vault_archives()');
 end if;
end $$;
commit;
