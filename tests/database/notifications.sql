do $$
declare
  actor text;
  target uuid;
  before_count bigint;
begin
  select count(*) into before_count from public.leads;
  select id into strict target from public.leads where notification_attempts=1;
  foreach actor in array array['anon','authenticated'] loop
    assert not has_function_privilege(actor,'public.claim_lead_notification(uuid,integer)','execute');
    assert not has_function_privilege(actor,'public.finish_lead_notification(uuid,integer,text)','execute');
  end loop;
  set local role service_role;
  assert public.claim_lead_notification(target,1) is null;
  assert not public.finish_lead_notification(target,1,'unexpected');
  assert public.finish_lead_notification(target,1,'failed');
  reset role;
  assert (select notification_status='failed' and notification_attempts=1 from public.leads where id=target);
  set local role service_role;
  assert public.claim_lead_notification(target,0) is null;
  assert public.claim_lead_notification(target,1)=2;
  assert not public.finish_lead_notification(target,1,'sent');
  reset role;
  assert (select notification_status='pending' from public.leads where id=target);
  update public.leads set notification_started_at=now()-interval '3 minutes' where id=target;
  set local role service_role;
  assert public.claim_lead_notification(target,2)=3;
  assert not public.finish_lead_notification(target,2,'failed');
  assert public.finish_lead_notification(target,3,'sent');
  assert not public.finish_lead_notification(target,3,'failed');
  assert public.claim_lead_notification(target,3) is null;
  reset role;
  assert (select notification_status='sent' and notification_attempts=3 and email='user@example.com'
    from public.leads where id=target);
  assert (select count(*) from public.leads)=before_count;
end;
$$;
