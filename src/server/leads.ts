import { rpc, type StorageConfig } from "./supabase";
import { notify, type MailConfig } from "./notifications";
import type { validateLead } from "../features/leads/validate";

type Submission = Extract<ReturnType<typeof validateLead>, { ok: true }>;
export type LeadGate = {
  origin?: string;
  transport?: typeof fetch;
  verify: (
    request: Request,
    token: string,
  ) => Promise<
    "verified" | "forbidden" | "unavailable" | { retryAfter: number }
  >;
  storage: StorageConfig;
  mail: MailConfig;
};

async function capture(
  lead: Submission["lead"],
  config: StorageConfig,
  transport?: typeof fetch,
) {
  const result = await rpc(
    config,
    "capture_lead",
    {
      payload: lead,
      policy_version: config.LEAD_PRIVACY_VERSION,
    },
    transport,
  );
  if (!result || typeof result !== "object" || !("outcome" in result))
    return "unavailable";
  if (
    result.outcome === "created" &&
    "id" in result &&
    typeof result.id === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      result.id,
    )
  )
    return { id: result.id };
  if (result.outcome === "retry" || result.outcome === "conflict")
    return result.outcome;
  return "unavailable";
}

export async function submitLead(
  request: Request,
  submission: Submission,
  requestId: string,
  gate?: LeadGate,
) {
  if (!gate) return "unavailable";
  let captured;
  try {
    const decision = await gate.verify(request, submission.turnstileToken);
    if (decision === "forbidden" || typeof decision === "object")
      return decision;
    if (decision !== "verified") return "unavailable";
    captured = await capture(submission.lead, gate.storage, gate.transport);
  } catch {
    // Provider errors may contain contact data or credentials.
    return "unavailable";
  }
  if (typeof captured === "string") return captured;
  const category = await notify(
    gate.storage,
    gate.mail,
    captured.id,
    0,
    gate.transport,
  );
  if (category !== "sent") console.error({ requestId, category });
  return "created" as const;
}
