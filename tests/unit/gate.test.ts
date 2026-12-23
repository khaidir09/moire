import { expect, it, vi } from "vitest";
import { checkGate } from "../../scripts/gate";
import { handleLead } from "../../src/features/leads/request";
import { createGate } from "../../src/server/protection";

const origin = "https://staging.example.org";
const session = "header.payload.signature";
const env = {
  PUBLIC_SITE_URL: origin,
  SUPABASE_URL: "https://fixture.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "fixture-service-key",
  LEAD_PRIVACY_VERSION: "test-v1",
  LEAD_RATE_SECRET: "fixture-rate-secret-with-32-characters",
  TURNSTILE_SECRET_KEY: "fixture-turnstile-secret",
  RESEND_API_KEY: "fixture-mail-key",
  LEAD_FROM_EMAIL: "from@example.com",
  LEAD_NOTIFICATION_EMAIL: "to@example.com",
};

function staging(limit = 5) {
  let used = 0;
  const calls: string[] = [];
  const gate = createGate(env, async (url) => {
    const name = String(url).split("/").pop()!;
    calls.push(name);
    if (name === "consume_lead_attempt")
      return Response.json(++used > limit ? 300 : 0);
    if (name === "siteverify")
      return Response.json({
        success: false,
        "error-codes": ["invalid-input-response"],
      });
    throw new Error("unexpected provider call");
  });
  expect(gate).toBeDefined();
  const transport = vi.fn<typeof fetch>((url, options) => {
    const request = new Request(url, options);
    // Request may drop forbidden browser headers, so set them explicitly.
    const headers = new Headers(options?.headers);
    headers.set("CF-Connecting-IP", "192.0.2.1");
    return handleLead(
      {
        url: request.url,
        method: request.method,
        body: request.body,
        headers,
      } as Request,
      gate,
    );
  });
  const wait = vi.fn(async () => {
    used = 0;
  });
  return { calls, transport, wait };
}

it("exercises rejection, quota and recovery without reaching storage", async () => {
  const { calls, transport, wait } = staging();
  const results = await checkGate(origin, session, transport, wait, () => 1000);
  expect(results.map(({ status }) => status)).toEqual([
    422, 413, 403, 403, 403, 403, 403, 403, 429, 403,
  ]);
  expect(calls.filter((name) => name === "siteverify")).toHaveLength(6);
  expect(calls).not.toContain("capture_lead");
  expect(wait.mock.calls).toEqual([[601000], [302000]]);
  expect(JSON.stringify(results)).not.toContain(session);
});

it("fails when the quota differs from five attempts", async () => {
  for (const limit of [4, 6]) {
    const { transport, wait } = staging(limit);
    await expect(checkGate(origin, session, transport, wait)).rejects.toThrow(
      /T05 token salah 5|T14 percobaan keenam/,
    );
  }
});

it("does not mistake an Access denial for an application rejection", async () => {
  await expect(
    checkGate(origin, session, async () => new Response("", { status: 403 })),
  ).rejects.toThrow("T04");
  await expect(
    checkGate(origin, session, async () =>
      Response.redirect("https://fixture.cloudflareaccess.com/"),
    ),
  ).rejects.toThrow("sesi Access");
  const transport = vi.fn<typeof fetch>();
  await expect(
    checkGate("http://example.org", session, transport),
  ).rejects.toThrow();
  await expect(checkGate(origin, "", transport)).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
