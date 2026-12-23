import { test, expect } from "@playwright/test";

test("T04 T05 T07 T10 · Worker rejects unsafe requests and never reports capture", async ({
  request,
  baseURL,
}) => {
  const origin = baseURL!;
  const path = "/api/leads";
  const lead = {
    submissionId: "550e8400-e29b-41d4-a716-446655440000",
    name: "Contoh",
    message: "<script>alert(1)</script> ' OR 1=1",
    email: "user@example.com",
    privacyAcknowledged: true,
    turnstileToken: "synthetic",
  };
  const get = await request.get(path);
  expect(get.status()).toBe(405);
  expect(get.headers().allow).toBe("POST");
  for (const [status, data, source, type] of [
    [403, lead, "https://example.org"],
    [403, lead, ""],
    [415, "text", origin, "text/plain"],
    [400, "{", origin],
    [413, "é".repeat(4097), origin],
    [422, { ...lead, email: null }, origin],
    [503, lead, origin],
  ] as const) {
    const response = await request.post(path, {
      headers: {
        ...(source ? { origin: source } : {}),
        "Content-Type": type ?? "application/json",
      },
      data: typeof data === "string" ? Buffer.from(data) : data,
    });
    expect(response.status()).toBe(status);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect([undefined, origin]).toContain(
      response.headers()["access-control-allow-origin"],
    );
    expect(await response.json()).toMatchObject({
      ok: false,
      requestId: expect.any(String),
      code: expect.any(String),
      fieldErrors: status === 422 ? { email: "contact_required" } : {},
    });
    expect(await response.text()).not.toMatch(
      /example.com|script|synthetic|Contoh/,
    );
  }
});

test("T05 · Worker pins configured origin before reaching providers", async ({
  request,
}) => {
  const origin = "http://127.0.0.1:15432";
  const response = await request.post(origin + "/api/leads", {
    headers: { origin },
    data: {},
  });
  expect(response.status()).toBe(403);
  expect(await response.json()).toMatchObject({ code: "ORIGIN", ok: false });
});

test("T08 · Worker records simulated Resend rejection without external calls", async ({
  request,
}) => {
  const result = await request.post("http://127.0.0.1:15432/__probe", {
    headers: { "X-Probe": "notification" },
  });
  expect(await result.json()).toEqual({
    outcome: "notification_failed",
    calls: ["claim_lead_notification", "emails", "finish_lead_notification"],
  });
});
