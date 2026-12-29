#!/usr/bin/env bash
set -euo pipefail
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS PGPORT PGHOST PGDATABASE PGUSER PGPASSWORD PGPASSFILE
export PATH="$(pg_config --bindir):$PATH"
dir=$(mktemp -d /tmp/moire-pg.XXXXXXXX)
cleanup() {
  if [[ -f "$dir/data/postmaster.pid" ]]; then
    pg_ctl -D "$dir/data" -m fast -w stop >/dev/null
  fi
  rm -rf -- "$dir"
}
trap cleanup EXIT
initdb -D "$dir/data" -U postgres -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$dir/data" -l "$dir/log" -o "-k $dir -c listen_addresses=''" -w start || { cat "$dir/log"; exit 1; }
sql=(psql -X -h "$dir" -U postgres -d postgres -v ON_ERROR_STOP=1 -qAt)
"${sql[@]}" <<'SQL'
create role anon;
create role authenticated;
create role service_role bypassrls;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
SQL
for migration in supabase/migrations/*.sql; do
  "${sql[@]}" -f "$migration"
done
"${sql[@]}" -f tests/database/verify-staging.sql
if [[ ${1:-} == --browser ]]; then
  shift
  MOIRE_TEST_SOCKET="$dir" pnpm exec playwright test "$@"
  exit 0
fi
payload='{"submissionId":"550e8400-e29b-41d4-a716-446655440000","name":"Contoh","email":"user@example.com","message":"Diskusi website"}'
pids=()
for i in {1..10}; do
  "${sql[@]}" -c "set role service_role; select public.capture_lead('$payload','v1')->>'outcome'" >"$dir/out$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hx created "$dir"/out* | wc -l) == 1 ]]
[[ $(grep -hx retry "$dir"/out* | wc -l) == 9 ]]
"${sql[@]}" -v payload="$payload" -f tests/database/access.sql
echo 'PASS PostgreSQL: 1 created, 9 retries, conflicts, constraints, RLS and grants'

window=$("${sql[@]}" -c 'select floor(extract(epoch from now()) / 600)::bigint')
if (( $(date +%s) % 600 >= 596 )); then
  sleep 5
  window=$("${sql[@]}" -c 'select floor(extract(epoch from now()) / 600)::bigint')
fi
pids=()
for i in {1..10}; do
  "${sql[@]}" -c "set role service_role; select public.consume_lead_attempt(repeat('a',64),$window)" >"$dir/rate$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
awk '$1==0 {allowed++} $1>=1 && $1<=600 {blocked++} END {exit !(allowed==5 && blocked==5)}' "$dir"/rate*
"${sql[@]}" -f tests/database/limits.sql
echo 'PASS T14: 5 allowed, 5 blocked, isolated keys, expiry and grants'

lead=$("${sql[@]}" -c "select id from public.leads where submission_id='550e8400-e29b-41d4-a716-446655440000'")
pids=()
for i in {1..5}; do
  "${sql[@]}" -c "set role service_role; select coalesce(public.claim_lead_notification('$lead',0),0)" >"$dir/claim$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hx 1 "$dir"/claim* | wc -l) == 1 ]]
[[ $(grep -hx 0 "$dir"/claim* | wc -l) == 4 ]]
"${sql[@]}" -f tests/database/notifications.sql
echo 'PASS T08: exclusive claim, failure, stale pending recovery, terminal sent and grants'

# Restore data into a freshly migrated database. A full schema restore would
# bring back the default anon grants that the migrations revoke.
createdb -h "$dir" -U postgres restored
restored=(psql -X -h "$dir" -U postgres -d restored -v ON_ERROR_STOP=1 -qAt)
"${restored[@]}" <<'SQL'
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
SQL
for migration in supabase/migrations/*.sql; do
  "${restored[@]}" -f "$migration"
done
pg_dump -h "$dir" -U postgres -d postgres -Fc --data-only --table=public.leads -f "$dir/leads.dump"
pg_restore -h "$dir" -U postgres -d restored --data-only --single-transaction --exit-on-error "$dir/leads.dump"
rows="select count(*), md5(string_agg(l::text, E'\n' order by id)) from public.leads l"
expected=$("${sql[@]}" -c "$rows")
[[ $expected != 0\|* && $("${restored[@]}" -c "$rows") == "$expected" ]]
"${restored[@]}" -f tests/database/verify-staging.sql
[[ $("${restored[@]}" -c "set role service_role; select public.capture_lead('$payload','v1')->>'outcome'") == retry ]]
echo 'PASS restore: identical leads, grants intact and idempotency preserved'
