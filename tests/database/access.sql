set test.payload = :'payload';
do $$
declare
  sample jsonb := current_setting('test.payload')::jsonb;
  actor text;
  statement text;
  patch jsonb;
  original public.leads%rowtype;
begin
  select * into strict original from public.leads;
  assert original.status = 'new' and original.notification_status = 'pending'
    and original.notification_attempts = 0 and original.privacy_ack_at = original.created_at;
  assert (select relrowsecurity from pg_class where oid = 'public.leads'::regclass);
  foreach actor in array array['anon','authenticated','service_role'] loop
    execute format('set local role %I',actor);
    foreach statement in array array[
      'update public.leads set status = ''closed''',
      'delete from public.leads',
      'insert into public.leads(status) values (''closed'')'
    ] || case when actor <> 'service_role' then array[
      'select id from public.leads',
      'insert into public.leads(name) values (''Contoh'')',
      'select public.capture_lead(''{}'', ''v1'')'
    ] else array[]::text[] end loop
      begin
        execute statement;
        raise exception 'unexpected grant for %: %', actor, statement;
      exception when insufficient_privilege then null;
      end;
    end loop;
    reset role;
  end loop;

  assert not has_function_privilege('anon','public.capture_lead(jsonb,text)','execute');
  assert not has_function_privilege('authenticated','public.capture_lead(jsonb,text)','execute');
  assert not has_column_privilege('service_role','public.leads','privacy_ack_at','insert');
  assert not has_column_privilege('service_role','public.leads','notification_status','update');
  -- Exercise RLS independently of REVOKE, then remove temporary grants.
  grant select, update, delete, insert on public.leads to anon, authenticated;
  foreach actor in array array['anon','authenticated'] loop
    execute format('set local role %I',actor);
    assert (select count(*) from public.leads) = 0;
    update public.leads set status='closed';
    assert not found;
    delete from public.leads;
    assert not found;
    begin
      insert into public.leads(submission_id,name,email,message,privacy_version)
      values(gen_random_uuid(),'Contoh','user@example.com','Diskusi website','v1');
      raise exception 'RLS insert allowed';
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;
  revoke all on public.leads from anon, authenticated;

  set local role service_role;
  assert public.capture_lead(sample,'v2')->>'outcome' = 'conflict';
  for patch in select value from jsonb_array_elements(
    '[{"name":"Berbeda"},{"businessName":"Bisnis"},{"email":"other@example.com"},
      {"phone":"+628123456789"},{"message":"Pesan berbeda"},{"serviceInterest":"strategi"},
      {"sourcePath":"/kontak"},{"utmSource":"a"},{"utmMedium":"b"},{"utmCampaign":"c"}]')
  loop
    assert public.capture_lead(sample || patch,'v1')->>'outcome' = 'conflict';
  end loop;
  for patch in select value from jsonb_array_elements(
    '[{"email":null},{"email":"bad"},{"phone":"123"},{"name":"X"},{"message":"short"},
      {"serviceInterest":"other"},{"sourcePath":"https://example.org"}]')
  loop
    begin
      perform public.capture_lead(sample || patch || jsonb_build_object('submissionId',gen_random_uuid()),'v1');
      raise exception 'invalid row accepted';
    exception when check_violation then null;
    end;
  end loop;
  reset role;
  assert (select count(*) from public.leads) = 1;
  assert (select l is not distinct from original from public.leads l);
  foreach statement in array array[
    'update public.leads set notification_attempts=-1',
    'update public.leads set notification_status=''invalid''',
    'update public.leads set budget_range=''other''',
    'update public.leads set message=repeat(''a'',1501)',
    'update public.leads set status=''invalid'''
  ] loop
    begin
      execute statement;
      raise exception 'invalid update accepted';
    exception when check_violation then null;
    end;
  end loop;
  update public.leads set status='contacted';
  assert (select updated_at > original.updated_at from public.leads);
  set local role service_role;
  assert public.capture_lead(sample,'v1')->>'outcome' = 'retry';
  assert public.capture_lead(sample || jsonb_build_object(
    'submissionId',gen_random_uuid(),'email',null,'phone','+628123456789',
    'message',$text$<script>alert(1)</script>'); DROP TABLE leads; --$text$,
    'status','closed','turnstileToken','synthetic'),'v1')->>'outcome' = 'created';
  reset role;
  assert (select count(*) from public.leads) = 2;
  assert (select status='new' and message=$text$<script>alert(1)</script>'); DROP TABLE leads; --$text$
    and to_jsonb(l)::text not like '%synthetic%' from public.leads l where email is null);
end;
$$;
