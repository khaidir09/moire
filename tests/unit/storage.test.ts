import { notify } from "../../src/server/notifications";
import { afterEach, expect, it, vi } from "vitest";
import { handleLead } from "../../src/features/leads/request";
import type { LeadGate } from "../../src/server/leads";

const id = "550e8400-e29b-41d4-a716-446655440000";
const origin = "https://example.org";
const mail = {
  key: "synthetic-mail",
  from: "from@example.org",
  to: "to@example.org",
};
const storage = {
  SUPABASE_URL: "https://fixture.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "synthetic",
  LEAD_PRIVACY_VERSION: "v1",
};
function send(gate: LeadGate, token = "token-a") {
  return handleLead(
    new Request(origin + "/api/leads", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        submissionId: id,
        name: " Contoh ",
        phone: "0812-345678",
        message: "Diskusi website ' <script>",
        privacyAcknowledged: true,
        turnstileToken: token,
      }),
    }),
    gate,
  );
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("T03 T06 verifies every attempt and sends only normalized fields to RPC", async () => {
  const rpc = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ outcome: "created", id }))
    .mockResolvedValueOnce(Response.json(1))
    .mockResolvedValueOnce(Response.json({ id: "mail-id" }))
    .mockResolvedValueOnce(Response.json(true))
    .mockResolvedValueOnce(Response.json({ outcome: "retry" }))
    .mockResolvedValueOnce(Response.json({ outcome: "conflict" }));
  vi.stubGlobal("fetch", rpc);
  const gate: LeadGate = {
    mail,
    storage,
    verify: vi.fn(async () => "verified" as const),
  };
  for (const [i, status] of [201, 200, 409].entries()) {
    const response = await send(gate, "token-" + i);
    expect(response.status).toBe(status);
    expect(await response.text()).not.toMatch(
      /synthetic|script|Contoh|550e8400/,
    );
    expect(gate.verify).toHaveBeenNthCalledWith(
      i + 1,
      expect.any(Request),
      "token-" + i,
    );
  }
  expect(rpc).toHaveBeenCalledTimes(6);
  const [url, options] = rpc.mock.calls[0];
  expect(String(url)).toBe(storage.SUPABASE_URL + "/rest/v1/rpc/capture_lead");
  expect(options).toMatchObject({
    method: "POST",
    redirect: "manual",
    headers: { apikey: "synthetic", Authorization: "Bearer synthetic" },
  });
  expect(options?.signal).toBeDefined();
  expect(JSON.parse(String(options?.body))).toEqual({
    policy_version: "v1",
    payload: {
      submissionId: id,
      name: "Contoh",
      phone: "+62812345678",
      message: "Diskusi website ' <script>",
      email: null,
      serviceInterest: null,
      businessName: null,
      sourcePath: null,
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
    },
  });
  expect(rpc.mock.calls[4][1]?.body).toBe(options?.body);
});
it("T05 T14 denied verification and invalid configuration never call storage", async () => {
  const rpc = vi.fn();
  vi.stubGlobal("fetch", rpc);
  for (const decision of ["forbidden", { retryAfter: 20 }] as const) {
    expect(
      (await send({ mail, storage, verify: async () => decision })).status,
    ).toBe(decision === "forbidden" ? 403 : 429);
  }
  for (const patch of [
    { SUPABASE_URL: "https://example.org" },
    { SUPABASE_SERVICE_ROLE_KEY: "" },
    { LEAD_PRIVACY_VERSION: "" },
  ]) {
    expect(
      (
        await send({
          mail,
          storage: { ...storage, ...patch },
          verify: async () => "verified",
        })
      ).status,
    ).toBe(503);
  }
  expect(rpc).not.toHaveBeenCalled();
});
it("T07 fails closed on ambiguous results or timeouts", async () => {
  const rpc = vi
    .fn()
    .mockRejectedValueOnce(new Error("synthetic timeout"))
    .mockResolvedValueOnce(Response.json({ outcome: "created" }))
    .mockResolvedValueOnce(new Response("synthetic", { status: 500 }))
    .mockResolvedValueOnce(new Response("bad json"));
  vi.stubGlobal("fetch", rpc);
  for (let i = 0; i < 4; i++) {
    const response = await send({
      mail,
      storage,
      verify: async () => "verified",
    });
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("synthetic");
  }
});

it.each([
  ["rejected", "notification_failed", "failed"],
  ["timeout", "notification_uncertain", null],
  ["invalid", "notification_uncertain", null],
  ["outage", "notification_uncertain", null],
  ["update", "notification_update", "sent"],
  ["claim", "notification_claim", null],
] as const)(
  "T08 preserves 201 after %s and logs only the safe category",
  async (scenario, category, status) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const mock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ outcome: "created", id }))
      .mockResolvedValueOnce(Response.json(scenario === "claim" ? null : 1));
    if (scenario === "timeout")
      mock.mockRejectedValueOnce(new Error("synthetic sensitive response"));
    else if (scenario === "rejected" || scenario === "outage")
      mock.mockResolvedValueOnce(
        new Response("synthetic", {
          status: scenario === "rejected" ? 422 : 503,
        }),
      );
    else
      mock.mockResolvedValueOnce(
        Response.json(scenario === "invalid" ? {} : { id: "mail-id" }),
      );
    mock.mockResolvedValueOnce(Response.json(scenario !== "update"));
    vi.stubGlobal("fetch", mock);
    const response = await send({
      storage,
      mail,
      verify: async () => "verified",
    });
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toEqual({ ok: true, requestId: expect.any(String) });
    expect(log.mock.calls).toEqual([[{ category, requestId: body.requestId }]]);
    expect(mock).toHaveBeenCalledTimes(
      scenario === "claim" ? 2 : status ? 4 : 3,
    );
    if (status)
      expect(JSON.parse(String(mock.mock.calls[3][1]?.body))).toEqual({
        lead_id: id,
        attempt: 1,
        outcome: status,
      });
  },
);

it("T08 operator retry uses the same key and omits prospect fields", async () => {
  const transport = vi.fn<typeof fetch>();
  for (const expected of [0, 1]) {
    transport
      .mockResolvedValueOnce(Response.json(expected + 1))
      .mockResolvedValueOnce(
        expected
          ? Response.json({ id: "mail-id" })
          : new Response(null, { status: 429 }),
      )
      .mockResolvedValueOnce(Response.json(true));
    expect(await notify(storage, mail, id, expected, transport)).toBe(
      expected ? "sent" : "notification_failed",
    );
    const [claim, options] = transport.mock.calls[3 * expected];
    expect(String(claim)).toContain("claim_lead_notification");
    expect(JSON.parse(String(options?.body))).toEqual({
      lead_id: id,
      expected_attempt: expected,
    });
    const [url, email] = transport.mock.calls[3 * expected + 1];
    expect(url).toBe("https://api.resend.com/emails");
    expect(email).toMatchObject({
      method: "POST",
      redirect: "manual",
      headers: {
        Authorization: "Bearer " + mail.key,
        "Idempotency-Key": "lead-notification/" + id,
      },
    });
    expect(email?.signal).toBeDefined();
    expect(JSON.parse(String(email?.body))).toEqual({
      to: [mail.to],
      from: mail.from,
      subject: expect.stringContaining(id),
      text: expect.stringContaining(id),
    });
  }
  expect(transport.mock.calls[1][1]?.body).toBe(
    transport.mock.calls[4][1]?.body,
  );
  transport.mockResolvedValueOnce(Response.json(null));
  expect(await notify(storage, mail, id, 1, transport)).toBe(
    "notification_claim",
  );
  expect(transport).toHaveBeenCalledTimes(7);
});
