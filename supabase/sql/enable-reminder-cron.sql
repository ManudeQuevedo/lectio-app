-- Run once after deploying lectio-reminders and creating the Vault secret
-- named lectio_cron_secret, matching the Edge Function's LECTIO_CRON_SECRET.
create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists pgcrypto with schema extensions;
select cron.schedule('lectio-reminders-every-minute','* * * * *',$job$
 with stamp as (select floor(extract(epoch from clock_timestamp()))::bigint::text as ts),
 secret as (select decrypted_secret as value from vault.decrypted_secrets where name='lectio_cron_secret' limit 1)
 select net.http_post(
  url:='https://ohkpasromsqeuhvzzqze.supabase.co/functions/v1/lectio-reminders',
  headers:=jsonb_build_object('Content-Type','application/json','x-lectio-timestamp',stamp.ts,'x-lectio-signature',encode(extensions.hmac(stamp.ts,secret.value,'sha256'),'hex')),
  body:='{}'::jsonb,timeout_milliseconds:=60000
 ) from stamp cross join secret where length(secret.value)>=32;
$job$);
