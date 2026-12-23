import { expect, it } from "vitest";
import { validateLead } from "../../src/features/leads/validate";
import { handleLead } from "../../src/features/leads/request";

const valid = {
  submissionId: "550e8400-e29b-41d4-a716-446655440000",
  name: "  Contoh ",
  message: "Diskusi website",
  email: "user@example.com",
  privacyAcknowledged: true,
  turnstileToken: "synthetic",
};
it("normalizes contact and separates the token", () => {
  const result = validateLead({
    ...valid,
    email: null,
    phone: "0812-3456-7890",
    serviceInterest: "website-otomasi",
  });
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.lead).toMatchObject({
      phone: "+6281234567890",
      name: "Contoh",
      email: null,
    });
    expect(result.lead).not.toHaveProperty("turnstileToken");
  }
});
it.each([
  null,
  [],
  true,
  { ...valid, email: null },
  ...Object.entries({
    name: "x".repeat(101),
    businessName: 42,
    message: "short",
    phone: "+000000000",
    email: "a@b",
    submissionId: "bad",
    privacyAcknowledged: "true",
    turnstileToken: " ",
    serviceInterest: "other",
    budgetRange: "other",
    sourcePath: "https://example.org",
    utmCampaign: "a".repeat(101),
    status: "closed",
    privacyVersion: "fake",
  }).map(([key, value]) => ({ ...valid, [key]: value })),
])("T04 rejects invalid input %#", (input) => {
  expect(validateLead(input).ok).toBe(false);
});
it("T04 counts streamed bytes without Content-Length", async () => {
  const origin = "https://example.org";
  const bytes = new TextEncoder().encode("é".repeat(4096));
  for (const extra of [0, 1]) {
    const body = new ReadableStream({
      start(c) {
        c.enqueue(bytes);
        if (extra) c.enqueue(new Uint8Array(extra));
        c.close();
      },
    });
    const init = {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body,
      duplex: "half",
    };
    const response = await handleLead(new Request(origin, init));
    expect(response.status).toBe(extra ? 413 : 400);
  }
});
