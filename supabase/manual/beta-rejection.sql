-- Apply once in the Melior Supabase SQL Editor BEFORE deploying the rejection UI.
-- Existing rows, privileges, and row-level security remain unchanged.
begin;
alter table public.melior_beta_requests
 drop constraint if exists melior_beta_requests_status_check;
alter table public.melior_beta_requests
 add constraint melior_beta_requests_status_check
 check (status in ('pending','verified','inviting','invited','rejected'));
commit;
