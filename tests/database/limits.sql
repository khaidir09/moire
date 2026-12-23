do $$
declare
  current_window bigint := floor(extract(epoch from now()) / 600);
  actor text;
begin
  foreach actor in array array['anon','authenticated'] loop
    assert not has_function_privilege(actor,'public.consume_lead_attempt(text,bigint)','execute');
    assert not has_schema_privilege(actor,'lead_protection','usage');
    assert not has_table_privilege(actor,'lead_protection.attempts','select');
  end loop;
  insert into lead_protection.attempts values(repeat('c',64),now()-interval '1 second',5);
  set local role service_role;
  assert public.consume_lead_attempt(repeat('b',64),current_window)=0;
  assert not exists(select from lead_protection.attempts where bucket=repeat('c',64));
  assert (select hits=5 from lead_protection.attempts where bucket=repeat('a',64));
end;
$$;
