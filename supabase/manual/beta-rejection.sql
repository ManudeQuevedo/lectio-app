-- Apply in the Melior Supabase SQL Editor BEFORE deploying the rejection UI.
-- Safe to run again if the previous beta-rejection.sql was already applied.
-- Existing rows, privileges and row-level security remain unchanged.
begin;
alter table public.melior_beta_requests
 drop constraint if exists melior_beta_requests_status_check;
alter table public.melior_beta_requests
 add constraint melior_beta_requests_status_check
 check (status in ('pending','verified','inviting','invited','rejected'));
alter table public.melior_beta_requests
 add column if not exists rejection_reason text,
 add column if not exists rejection_note text,
 add column if not exists rejected_at timestamptz,
 add column if not exists rejection_mail_status text,
 add column if not exists rejection_mail_id text,
 add column if not exists rejection_mail_at timestamptz,
 add column if not exists rejection_mail_subject text,
 add column if not exists rejection_mail_text text,
 add column if not exists followup_blocked boolean not null default false;
alter table public.melior_beta_requests
 drop constraint if exists melior_beta_rejection_details_check;
alter table public.melior_beta_requests
 add constraint melior_beta_rejection_details_check check (
   (rejection_reason is null and rejection_note is null and rejected_at is null)
   or (status in ('rejected','inviting','invited') and rejected_at is not null and rejection_reason is not null
       and rejection_reason in ('capacity','scope','duplicate','abuse','other')
       and ((rejection_reason = 'other' and rejection_note is not null
             and char_length(btrim(rejection_note)) between 1 and 300)
            or (rejection_reason <> 'other' and rejection_note is null)))
 );
alter table public.melior_beta_requests
 drop constraint if exists melior_beta_rejection_mail_check;
alter table public.melior_beta_requests
 add constraint melior_beta_rejection_mail_check check (
  rejection_mail_status is null or (rejected_at is not null and rejection_mail_status in ('sending','accepted','review_required')
  and (rejection_mail_status <> 'accepted' or (rejection_mail_id is not null and rejection_mail_at is not null and rejection_mail_text is not null and rejection_mail_subject is not null)))
 );
commit;
