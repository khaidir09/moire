import { submitLead, type LeadGate } from "../../server/leads";
import { validateLead } from "./validate";

const statuses = {
  METHOD: 405,
  CONFLICT: 409,
  BOT: 403,
  RATE_LIMIT: 429,
  ORIGIN: 403,
  MEDIA_TYPE: 415,
  TOO_LARGE: 413,
  INVALID_JSON: 400,
  VALIDATION: 422,
  UNAVAILABLE: 503,
} as const;
const limit = 8192;

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const bytes = new Uint8Array(limit);
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (size + chunk.value.length > limit) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      bytes.set(chunk.value, size);
      size += chunk.value.length;
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(0, size),
    );
  } finally {
    reader.releaseLock();
  }
}

export async function handleLead(request: Request, gate?: LeadGate) {
  const requestId = crypto.randomUUID();
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  function reject(
    code: keyof typeof statuses,
    fieldErrors: Record<string, string> = {},
  ) {
    if (code === "METHOD") headers.set("Allow", "POST");
    return Response.json(
      { ok: false, code, requestId, fieldErrors },
      { status: statuses[code], headers },
    );
  }
  if (request.method !== "POST") return reject("METHOD");
  const origin = new URL(request.url).origin;
  if (
    request.headers.get("origin") !== origin ||
    (gate?.origin && gate.origin !== origin)
  )
    return reject("ORIGIN");
  if (
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
      request.headers.get("content-type") ?? "",
    ) ||
    request.headers.has("content-encoding")
  )
    return reject("MEDIA_TYPE");
  if (Number(request.headers.get("content-length")) > limit)
    return reject("TOO_LARGE");
  let input: unknown;
  try {
    const body = await readBody(request);
    if (body === null) return reject("TOO_LARGE");
    input = JSON.parse(body);
  } catch {
    return reject("INVALID_JSON");
  }
  const result = validateLead(input);
  if (!result.ok) return reject("VALIDATION", result.errors);
  const outcome = await submitLead(request, result, requestId, gate);
  if (outcome && typeof outcome === "object") {
    headers.set("Retry-After", String(outcome.retryAfter));
    return reject("RATE_LIMIT");
  }
  switch (outcome) {
    case "created":
    case "retry":
      return Response.json(
        { ok: true, requestId },
        { status: outcome === "created" ? 201 : 200, headers },
      );
    case "conflict":
      return reject("CONFLICT");
    case "forbidden":
      return reject("BOT");
    default:
      return reject("UNAVAILABLE");
  }
}
