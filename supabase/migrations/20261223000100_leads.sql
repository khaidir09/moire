begin;
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid unique not null,
  name text not null check (char_length(btrim(name, E' \t\n\r')) between 2 and 100 and char_length(name) <= 100),
  business_name text check (char_length(business_name) between 1 and 150),
  email text check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  phone text check (phone ~ '^[+][1-9][0-9]{7,14}$'),
  check (email is not null or phone is not null),
  service_interest text check (service_interest in ('strategi','kreatif-sosial','website-otomasi','pertumbuhan-terpadu')),
  budget_range text check (budget_range is null),
  message text not null check (char_length(btrim(message, E' \t\n\r')) between 10 and 1500 and char_length(message) <= 1500),
  privacy_ack_at timestamptz not null default now(),
  privacy_version text not null check (char_length(btrim(privacy_version, E' \t\n\r')) > 0 and char_length(privacy_version) <= 64),
  source_path text check (source_path = '/kontak'),
  utm_source text check (char_length(utm_source) between 1 and 100),
  utm_medium text check (char_length(utm_medium) between 1 and 100),
  utm_campaign text check (char_length(utm_campaign) between 1 and 100),
  status text not null default 'new' check (status in ('new','contacted','qualified','closed','spam')),
  notification_status text not null default 'pending' check (notification_status in ('pending','sent','failed')),
  notification_attempts integer not null default 0 check (notification_attempts >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.leads enable row level security;
revoke all on public.leads from public, anon, authenticated, service_role;
create index leads_status_created on public.leads (status, created_at);
create index leads_notification_created on public.leads (notification_status, created_at);

create function public.touch_leads_updated_at() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.touch_leads_updated_at() from public, anon, authenticated, service_role;
create trigger leads_updated before update on public.leads
for each row execute function public.touch_leads_updated_at();

-- Only the normalized request fields are writable during capture.
grant insert (submission_id, name, business_name, email, phone, service_interest,
  message, privacy_version, source_path, utm_source, utm_medium, utm_campaign),
  select (id, submission_id, name, business_name, email, phone, service_interest,
  message, privacy_version, source_path, utm_source, utm_medium, utm_campaign)
  on public.leads to service_role;

create function public.capture_lead(payload jsonb, policy_version text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  candidate public.leads%rowtype;
  stored public.leads%rowtype;
  new_id uuid;
begin
  candidate.submission_id := payload->>'submissionId';
  candidate.name := payload->>'name';
  candidate.business_name := payload->>'businessName';
  candidate.email := payload->>'email';
  candidate.phone := payload->>'phone';
  candidate.service_interest := payload->>'serviceInterest';
  candidate.message := payload->>'message';
  candidate.privacy_version := policy_version;
  candidate.source_path := payload->>'sourcePath';
  candidate.utm_source := payload->>'utmSource';
  candidate.utm_medium := payload->>'utmMedium';
  candidate.utm_campaign := payload->>'utmCampaign';

  insert into public.leads (submission_id, name, business_name, email, phone,
    service_interest, message, privacy_version, source_path, utm_source, utm_medium, utm_campaign)
  values (candidate.submission_id, candidate.name, candidate.business_name, candidate.email,
    candidate.phone, candidate.service_interest, candidate.message, candidate.privacy_version,
    candidate.source_path, candidate.utm_source, candidate.utm_medium, candidate.utm_campaign)
  on conflict (submission_id) do nothing returning id into new_id;

  if new_id is not null then
    return jsonb_build_object('outcome','created','id',new_id);
  end if;

  select submission_id, name, business_name, email, phone, service_interest,
    message, privacy_version, source_path, utm_source, utm_medium, utm_campaign
  into strict stored.submission_id, stored.name, stored.business_name, stored.email,
    stored.phone, stored.service_interest, stored.message, stored.privacy_version,
    stored.source_path, stored.utm_source, stored.utm_medium, stored.utm_campaign
  from public.leads where submission_id = candidate.submission_id;

  if stored is not distinct from candidate then
    return jsonb_build_object('outcome','retry');
  end if;
  return jsonb_build_object('outcome','conflict');
end;
$$;
revoke all on function public.capture_lead(jsonb,text) from public, anon, authenticated, service_role;
grant execute on function public.capture_lead(jsonb,text) to service_role;
commit;
