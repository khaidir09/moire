begin;
create schema lead_protection;
revoke all on schema lead_protection from public, anon, authenticated;
grant usage on schema lead_protection to service_role;

create table lead_protection.attempts (
  bucket text primary key check (bucket ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  hits smallint not null default 1 check (hits between 1 and 5)
);
create index lead_attempt_expiry on lead_protection.attempts(expires_at);
alter table lead_protection.attempts enable row level security;
revoke all on lead_protection.attempts from public, anon, authenticated, service_role;
grant select, insert, update(hits), delete on lead_protection.attempts to service_role;

create function public.consume_lead_attempt(bucket_key text, window_id bigint)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  deadline timestamptz := to_timestamp((window_id + 1) * 600);
begin
  if window_id is distinct from floor(extract(epoch from statement_timestamp()) / 600)::bigint then
    raise exception 'invalid window';
  end if;
  delete from lead_protection.attempts where bucket in (
    select bucket from lead_protection.attempts where expires_at <= statement_timestamp()
    order by expires_at limit 100 for update skip locked
  );
  insert into lead_protection.attempts as a (bucket, expires_at)
    values (bucket_key, deadline)
    on conflict (bucket) do update set hits = a.hits + 1 where a.hits < 5;
  if found then return 0; end if;
  return ceil(extract(epoch from deadline - statement_timestamp()))::integer;
end;
$$;
revoke all on function public.consume_lead_attempt(text,bigint) from public, anon, authenticated, service_role;
grant execute on function public.consume_lead_attempt(text,bigint) to service_role;
commit;
