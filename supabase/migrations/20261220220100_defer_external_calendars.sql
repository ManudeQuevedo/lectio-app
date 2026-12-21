-- Keep reminders and their quiet-hour settings; retire external availability metadata.
begin;
alter table public.lectio_notification_prefs
  alter column respect_calendar set default false;
update public.lectio_notification_prefs
   set respect_calendar = false, busy = '[]'::jsonb
 where respect_calendar or busy <> '[]'::jsonb;
-- Stale web clients must not repopulate calendar availability.
alter table public.lectio_notification_prefs
  add constraint external_calendars_deferred
  check (respect_calendar = false and busy = '[]'::jsonb);
commit;
