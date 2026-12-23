import { rpc, type StorageConfig } from "./supabase.ts";

export type MailConfig = { key: string; from: string; to: string };
const address =
  /^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
export function mailConfig(
  env: Record<string, unknown>,
): MailConfig | undefined {
  const {
    RESEND_API_KEY: key,
    LEAD_FROM_EMAIL: from,
    LEAD_NOTIFICATION_EMAIL: to,
  } = env;
  if (
    typeof key !== "string" ||
    !/^\S+$/.test(key) ||
    key === env.SUPABASE_SERVICE_ROLE_KEY ||
    typeof from !== "string" ||
    typeof to !== "string" ||
    from.length > 254 ||
    to.length > 254 ||
    !address.test(from) ||
    !address.test(to)
  )
    return;
  return { key, from, to };
}

async function send(mail: MailConfig, id: string, transport: typeof fetch) {
  const response = await transport("https://api.resend.com/emails", {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(3000),
    headers: {
      Authorization: "Bearer " + mail.key,
      "Content-Type": "application/json",
      "Idempotency-Key": "lead-notification/" + id,
    },
    body: JSON.stringify({
      from: mail.from,
      to: [mail.to],
      subject: "Prospek baru · " + id,
      text:
        "Buka dashboard Supabase dengan akun operator dan MFA. Cari ID prospek " +
        id +
        " di tabel leads.",
    }),
  });
  if ([400, 401, 403, 404, 422, 429].includes(response.status)) return "failed";
  if (!response.ok) return "pending";
  const result: unknown = await response.json();
  return result &&
    typeof result === "object" &&
    "id" in result &&
    typeof result.id === "string" &&
    result.id.trim()
    ? "sent"
    : "pending";
}

// Never turn a committed insert into a capture error, including on ambiguous timeouts.
export async function notify(
  storage: StorageConfig,
  mail: MailConfig,
  id: string,
  expected: number,
  transport: typeof fetch = fetch,
) {
  let category:
    "notification_claim" | "notification_uncertain" | "notification_update" =
    "notification_claim";
  try {
    const attempt = await rpc(
      storage,
      "claim_lead_notification",
      { lead_id: id, expected_attempt: expected },
      transport,
    );
    if (attempt !== expected + 1) return category;
    category = "notification_uncertain";
    const outcome = await send(mail, id, transport);
    if (outcome === "pending") return category;
    category = "notification_update";
    const saved = await rpc(
      storage,
      "finish_lead_notification",
      { lead_id: id, attempt, outcome },
      transport,
    );
    if (saved !== true) return category;
    return outcome === "sent" ? "sent" : "notification_failed";
  } catch {
    // Only the current phase is safe to expose. Provider errors can contain PII.
    return category;
  }
}
