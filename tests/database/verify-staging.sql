-- Run as operator after all three migrations. No fixtures or privilege changes.
begin read only;
do $$
declare
  target regclass;
  rpc regprocedure;
  client text;
begin
  foreach target in array array['public.leads'::regclass, 'lead_protection.attempts'::regclass] loop
    if not (select relrowsecurity from pg_class where oid = target)
       or exists (select from pg_policy where polrelid = target) then
      raise exception 'Unexpected RLS configuration on %', target;
    end if;
    foreach client in array array['anon', 'authenticated'] loop
      if has_table_privilege(client, target, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
         or has_any_column_privilege(client, target, 'SELECT,INSERT,UPDATE,REFERENCES') then
        raise exception 'Unexpected access for % on %', client, target;
      end if;
    end loop;
  end loop;

  foreach rpc in array array[
    'public.capture_lead(jsonb,text)'::regprocedure,
    'public.consume_lead_attempt(text,bigint)'::regprocedure,
    'public.claim_lead_notification(uuid,integer)'::regprocedure,
    'public.finish_lead_notification(uuid,integer,text)'::regprocedure
  ] loop
    if has_function_privilege('anon', rpc, 'EXECUTE')
       or has_function_privilege('authenticated', rpc, 'EXECUTE')
       or not has_function_privilege('service_role', rpc, 'EXECUTE') then
      raise exception 'Unexpected EXECUTE grants on %', rpc;
    end if;
  end loop;

  if has_any_column_privilege('service_role', 'public.leads', 'UPDATE')
     or has_table_privilege('service_role', 'public.leads', 'DELETE,TRUNCATE')
     or not has_column_privilege('service_role', 'public.leads', 'id', 'SELECT')
     or not has_column_privilege('service_role', 'public.leads', 'submission_id', 'INSERT') then
    raise exception 'Unexpected service_role privileges on leads';
  end if;
end $$;
rollback;
