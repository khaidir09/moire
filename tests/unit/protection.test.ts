import { afterEach, expect, it, vi } from "vitest";
import { createGate } from "../../src/server/protection";
import { handleLead } from "../../src/features/leads/request";

const origin = "https://example.org";
const config = {
  RESEND_API_KEY: "synthetic-mail",
  LEAD_FROM_EMAIL: "from@example.org",
  LEAD_NOTIFICATION_EMAIL: "to@example.org",
  PUBLIC_SITE_URL: origin,
  SUPABASE_URL: "https://fixture.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "synthetic-storage",
  LEAD_PRIVACY_VERSION: "v1",
  TURNSTILE_SECRET_KEY: "synthetic-turnstile",
  LEAD_RATE_SECRET: "synthetic-rate-material".repeat(2),
};
const challenge = {
  success: true,
  hostname: "example.org",
  action: "lead_submit",
};
const ip = "192.0.2.1";
function submit(address = ip, site = origin, env = config) {
  return handleLead(
    new Request(site + "/api/leads", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: site,
        "CF-Connecting-IP": address,
        "X-Forwarded-For": ip,
      },
      body: JSON.stringify({
        submissionId: "550e8400-e29b-41d4-a716-446655440000",
        name: "Contoh",
        email: "user@example.com",
        message: "Informasi layanan",
        privacyAcknowledged: true,
        turnstileToken: "synthetic-token",
      }),
    }),
    createGate(env),
  );
}
function transport() {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", mock);
  return mock;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("T05 validates bindings, canonical origin and trusted address before calling providers", async () => {
  const mock = transport();
  for (const key of Object.keys(config))
    expect(createGate({ ...config, [key]: "" })).toBeUndefined();
  for (const patch of [
    { PUBLIC_SITE_URL: "http://example.org" },
    { PUBLIC_SITE_URL: origin + "/bad" },
    { LEAD_RATE_SECRET: "short" },
    { LEAD_NOTIFICATION_EMAIL: "to@example.org,other@example.org" },
    { LEAD_FROM_EMAIL: "from@example.org\r\nBcc: other@example.org" },
    { RESEND_API_KEY: config.TURNSTILE_SECRET_KEY },
    { TURNSTILE_SECRET_KEY: config.LEAD_RATE_SECRET },
    { TURNSTILE_SECRET_KEY: "1x" + "0".repeat(30) + "AA" },
  ])
    expect(createGate({ ...config, ...patch })).toBeUndefined();
  expect((await submit(ip, "https://other.example.org")).status).toBe(403);
  for (const address of [
    "",
    "999.999.999.999",
    "2001:::",
    "abc",
    ip + ", " + ip,
  ])
    expect((await submit(address)).status).toBe(503);
  expect(mock).not.toHaveBeenCalled();
});

it.each([
  [{ success: false, "error-codes": ["timeout-or-duplicate"] }, 403],
  [{ success: false, "error-codes": ["invalid-input-response"] }, 403],
  [{ success: false, "error-codes": ["invalid-input-secret"] }, 503],
  [{ success: false, "error-codes": ["internal-error"] }, 503],
  [{ ...challenge, hostname: "elsewhere.example.org" }, 403],
  [{ ...challenge, action: "login" }, 403],
  [{ success: "true" }, 503],
] as const)(
  "T05 rejects a failed or mismatched challenge %#",
  async (result, status) => {
    const mock = transport()
      .mockResolvedValueOnce(Response.json(0))
      .mockResolvedValueOnce(Response.json(result));
    const response = await submit();
    expect(response.status).toBe(status);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(await response.text()).not.toMatch(/synthetic|192\.0/);
  },
);

it("T14 returns Retry-After before Siteverify, rotating the private key by address and window", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(600000);
  const mock = transport().mockImplementation(async () => Response.json(123));
  for (const address of [ip, ip, "2001:db8::1", "2001:db8:0:0:0:0:0:1"]) {
    const response = await submit(address);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("123");
  }
  clock.mockReturnValue(1200000);
  await submit();
  expect(mock).toHaveBeenCalledTimes(5);
  const keys = mock.mock.calls.map(([url, init]) => {
    expect(String(url)).toBe(
      config.SUPABASE_URL + "/rest/v1/rpc/consume_lead_attempt",
    );
    expect(String(init?.body)).not.toMatch(/192\.0|2001:|synthetic|Contoh/);
    const body = JSON.parse(String(init?.body));
    expect(body.bucket_key).toMatch(/^[a-f0-9]{64}$/);
    return body.bucket_key;
  });
  expect(keys[0]).toBe(keys[1]);
  expect(keys[2]).toBe(keys[3]);
  expect(new Set(keys).size).toBe(3);
});
it("T07 does not store on malformed quota, quota timeout or verification outage", async () => {
  for (const value of [null, 601, -1, 0.5, "0", false]) {
    const mock = transport().mockResolvedValueOnce(Response.json(value));
    expect((await submit()).status).toBe(503);
    expect(mock).toHaveBeenCalledTimes(1);
  }
  const mock = transport()
    .mockRejectedValueOnce(new Error("timeout"))
    .mockResolvedValueOnce(Response.json(0))
    .mockRejectedValueOnce(new Error("timeout"));
  expect((await submit()).status).toBe(503);
  expect((await submit()).status).toBe(503);
  expect(mock).toHaveBeenCalledTimes(3);
});
it("T03 T06 only captures after rate and Siteverify on each attempt", async () => {
  const mock = transport();
  for (const outcome of ["created", "retry"]) {
    mock
      .mockResolvedValueOnce(Response.json(0))
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(
        Response.json({ outcome, id: "550e8400-e29b-41d4-a716-446655440000" }),
      );
    if (outcome === "created")
      mock
        .mockResolvedValueOnce(Response.json(1))
        .mockResolvedValueOnce(Response.json({ id: "mail-id" }))
        .mockResolvedValueOnce(Response.json(true));
    expect((await submit()).status).toBe(outcome === "created" ? 201 : 200);
  }
  expect(mock).toHaveBeenCalledTimes(9);
  for (const offset of [0, 6]) {
    const [url, options] = mock.mock.calls[offset + 1];
    expect(url).toBe(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    );
    expect(options?.redirect).toBe("manual");
    expect(options?.signal).toBeDefined();
    expect(String(options?.body)).toBe(
      "secret=synthetic-turnstile&response=synthetic-token",
    );
    expect(String(mock.mock.calls[offset + 2][0])).toContain(
      "/rpc/capture_lead",
    );
  }
});

it("stops before capture on redirects from the limiter or Siteverify", async () => {
  const redirect = () => Response.redirect("https://example.org/other", 307);
  const mock = transport()
    .mockResolvedValueOnce(redirect())
    .mockResolvedValueOnce(Response.json(0))
    .mockResolvedValueOnce(redirect());
  expect((await submit()).status).toBe(503);
  expect((await submit()).status).toBe(503);
  expect(mock).toHaveBeenCalledTimes(3);
  for (const [, options] of mock.mock.calls) {
    expect(options?.redirect).toBe("manual");
  }
});
