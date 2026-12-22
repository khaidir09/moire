import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

const host = "fixture.supabase.co";
const id = "550e8400-e29b-41d4-a716-446655440000";
function run(args: string[]) {
  // Replace the entire transport in a fresh process before the CLI loads.
  const fixture = `
 let calls=0;
 globalThis.fetch=async(url,init)=>{
   const body=JSON.parse(init.body);
   calls++;
   if(calls===1 && String(url).endsWith('/claim_lead_notification') && body.expected_attempt===2) return Response.json(3);
   if(calls===2 && String(url)==='https://api.resend.com/emails') return Response.json({id:'fixture'});
   if(calls===3 && String(url).endsWith('/finish_lead_notification')) return Response.json(body.attempt===3 && body.outcome==='sent');
   throw Error('Unexpected call');
 };
 process.once('beforeExit',()=>console.log('calls='+calls));`;
  return spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--import",
      "data:text/javascript," + encodeURIComponent(fixture),
      "scripts/retry-notification.ts",
      ...args,
    ],
    {
      encoding: "utf8",
      timeout: 5000,
      env: {
        SUPABASE_URL: "https://" + host,
        SUPABASE_SERVICE_ROLE_KEY: "synthetic-storage",
        LEAD_PRIVACY_VERSION: "v1",
        RESEND_API_KEY: "synthetic-mail",
        LEAD_FROM_EMAIL: "from@example.org",
        LEAD_NOTIFICATION_EMAIL: "to@example.org",
      },
    },
  );
}
it("T08 CLI requires matching project, one ID, expected count and confirmation", () => {
  for (const args of [
    [host, id, "2"],
    ["other.supabase.co", id, "2", "--confirmed-unsent"],
    [host, id, "-1", "--confirmed-unsent"],
    [host, id, "2", "--confirmed-unsent", id],
  ]) {
    const result = run(args);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(2);
    expect(result.stdout, result.stderr).toContain("calls=0");
  }
  const result = run([host, id, "2", "--confirmed-unsent"]);
  expect(result.status).toBe(0);
  expect(result.stdout).toBe("sent\ncalls=3\n");
});
