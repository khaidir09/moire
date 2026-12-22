import { execFileSync } from "node:child_process";
import { createGate } from "../../src/server/protection";
import { handleLead } from "../../src/features/leads/request";
import type { Page } from "@playwright/test";

export function sql(statement: string, payload: unknown = {}) {
  const socket = process.env.MOIRE_TEST_SOCKET;
  if (!socket || !/^\/tmp\/moire-pg\.[A-Za-z0-9]+$/.test(socket))
    throw Error("Missing isolated database");
  return execFileSync(
    "psql",
    [
      "-X",
      "-h",
      socket,
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-qAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-v",
      "body=" + JSON.stringify(payload),
    ],
    { input: statement, encoding: "utf8" },
  ).trim();
}
const calls = new Map([
  [
    "consume_lead_attempt",
    "public.consume_lead_attempt(b->>'bucket_key',(b->>'window_id')::bigint)",
  ],
  ["capture_lead", "public.capture_lead(b->'payload',b->>'policy_version')"],
  [
    "claim_lead_notification",
    "public.claim_lead_notification((b->>'lead_id')::uuid,(b->>'expected_attempt')::integer)",
  ],
  [
    "finish_lead_notification",
    "public.finish_lead_notification((b->>'lead_id')::uuid,(b->>'attempt')::integer,b->>'outcome')",
  ],
]);
const site = "https://contact.example.org";
export async function connect(page: Page, loseFirst = false) {
  const results: number[] = [];
  let emails = 0;
  const gate = createGate(
    {
      PUBLIC_SITE_URL: site,
      SUPABASE_URL: "https://fixture.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "synthetic-storage",
      LEAD_PRIVACY_VERSION: "v1",
      RESEND_API_KEY: "synthetic-mail",
      LEAD_FROM_EMAIL: "from@example.org",
      LEAD_NOTIFICATION_EMAIL: "to@example.org",
      LEAD_RATE_SECRET: "local-synthetic-rate-material-only",
      TURNSTILE_SECRET_KEY: "synthetic-turnstile",
    },
    async (url, options) => {
      const target = new URL(String(url));
      if (target.hostname === "challenges.cloudflare.com")
        return Response.json({
          success: true,
          action: "lead_submit",
          hostname: "contact.example.org",
        });
      if (target.hostname === "api.resend.com") {
        emails++;
        return loseFirst
          ? new Response(null, { status: 422 })
          : Response.json({ id: "synthetic-message" });
      }
      const call = calls.get(target.pathname.split("/").pop()!);
      if (!call || target.hostname !== "fixture.supabase.co")
        throw Error("Unexpected provider");
      const value = sql(
        "set role service_role; select to_json(" +
          call +
          ") from (select :'body'::jsonb b) input;",
        JSON.parse(String(options?.body)),
      );
      return Response.json(JSON.parse(value || "null"));
    },
  );
  if (!gate) throw Error("Invalid fixture");
  await page.route("**/api/leads", async (route) => {
    const req = route.request();
    const headers = new Headers(req.headers());
    if (headers.get("origin") !== new URL(req.url()).origin)
      throw Error("Unexpected origin");
    headers.set("origin", site);
    headers.set("CF-Connecting-IP", loseFirst ? "192.0.2.2" : "192.0.2.1");
    const response = await handleLead(
      new Request(site + "/api/leads", {
        method: req.method(),
        body: req.postData(),
        headers,
      }),
      gate,
    );
    results.push(response.status);
    if (loseFirst && results.length === 1) return route.abort();
    await route.fulfill({
      status: response.status,
      body: await response.text(),
      headers: Object.fromEntries(response.headers),
    });
  });
  return { results, emailCount: () => emails };
}
