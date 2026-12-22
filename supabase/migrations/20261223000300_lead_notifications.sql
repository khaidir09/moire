begin;
alter table public.leads add column notification_started_at timestamptz;

-- Narrow write capabilities. API roles have no direct UPDATE on leads.
create function public.claim_lead_notification(lead_id uuid, expected_attempt integer)
returns integer language sql security definer set search_path = '' as $$
  update public.leads
  set notification_status = 'pending',
      notification_attempts = notification_attempts + 1,
      notification_started_at = statement_timestamp()
  where id = lead_id and notification_attempts = expected_attempt
    and (notification_status = 'failed' or
      (notification_status = 'pending' and
        (notification_started_at is null or
         notification_started_at <= statement_timestamp() - interval '2 minutes')))
  returning notification_attempts;
$$;

create function public.finish_lead_notification(lead_id uuid, attempt integer, outcome text)
returns boolean language sql security definer set search_path = '' as $$
  with changed as (
    update public.leads set notification_status = outcome
    where id = lead_id and notification_attempts = attempt and attempt > 0
      and notification_status = 'pending' and outcome in ('sent','failed')
    returning id
  )
  select exists(select from changed);
$$;

revoke all on function public.claim_lead_notification(uuid,integer),
  public.finish_lead_notification(uuid,integer,text) from public, anon, authenticated, service_role;
grant execute on function public.claim_lead_notification(uuid,integer),
  public.finish_lead_notification(uuid,integer,text) to service_role;
commit;
