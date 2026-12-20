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
 add column if not exists rejected_at timestamptz;
alter table public.melior_beta_requests
 drop constraint if exists melior_beta_rejection_details_check;
alter table public.melior_beta_requests
 add constraint melior_beta_rejection_details_check check (
   (rejection_reason is null and rejection_note is null and rejected_at is null)
   or (status = 'rejected' and rejected_at is not null and rejection_reason is not null
       and rejection_reason in ('capacity','scope','duplicate','abuse','other')
       and ((rejection_reason = 'other' and rejection_note is not null
             and char_length(btrim(rejection_note)) between 1 and 300)
            or (rejection_reason <> 'other' and rejection_note is null)))
 );
commit;
