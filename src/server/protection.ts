import type { LeadGate } from "./leads";
import { rpc, validStorage } from "./supabase";
import { mailConfig } from "./notifications";

function clientAddress(request: Request) {
  const value = request.headers.get("CF-Connecting-IP");
  if (!value || !/^[a-f0-9:.]{3,45}$/i.test(value)) return;
  if (value.includes(":")) {
    const url = "https://[" + value + "]/";
    return URL.canParse(url) ? new URL(url).hostname : undefined;
  }
  if (
    value.split(".").length !== 4 ||
    !value
      .split(".")
      .every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255)
  )
    return;
  return value;
}

const encoder = new TextEncoder();
async function bucketFor(ip: string, windowId: number, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode("leads:" + windowId + ":" + ip),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function verifyToken(
  token: string,
  secret: string,
  hostname: string,
  transport: typeof fetch,
) {
  const response = await transport(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(3000),
      body: new URLSearchParams({ secret, response: token }),
    },
  );
  if (response.status !== 200) return "unavailable";
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("success" in result))
    return "unavailable";
  if (result.success === false) {
    const codes = "error-codes" in result ? result["error-codes"] : null;
    return Array.isArray(codes) &&
      codes.length &&
      codes.every((code) =>
        [
          "invalid-input-response",
          "timeout-or-duplicate",
          "missing-input-response",
        ].includes(code),
      )
      ? "forbidden"
      : "unavailable";
  }
  if (result.success !== true) return "unavailable";
  return "hostname" in result &&
    result.hostname === hostname &&
    "action" in result &&
    result.action === "lead_submit"
    ? "verified"
    : "forbidden";
}

export function createGate(
  env: Record<string, unknown>,
  transport: typeof fetch = fetch,
): LeadGate | undefined {
  function read(name: string) {
    const value = env[name];
    return typeof value === "string" && value.trim() === value ? value : "";
  }
  const storage = {
    SUPABASE_URL: read("SUPABASE_URL"),
    SUPABASE_SERVICE_ROLE_KEY: read("SUPABASE_SERVICE_ROLE_KEY"),
    LEAD_PRIVACY_VERSION: read("LEAD_PRIVACY_VERSION"),
  };
  const mail = mailConfig(env);
  const site = read("PUBLIC_SITE_URL");
  const rateSecret = read("LEAD_RATE_SECRET");
  const challengeSecret = read("TURNSTILE_SECRET_KEY");
  if (
    !mail ||
    !validStorage(storage) ||
    !URL.canParse(site) ||
    !challengeSecret ||
    /^\d+x0{10,}/i.test(challengeSecret) ||
    rateSecret.length < 32 ||
    new Set([
      mail.key,
      challengeSecret,
      rateSecret,
      storage.SUPABASE_SERVICE_ROLE_KEY,
    ]).size !== 4
  )
    return;
  const { origin, protocol, hostname } = new URL(site);
  if (protocol !== "https:" || (site !== origin && site !== origin + "/"))
    return;
  return {
    origin,
    transport,
    storage,
    mail,
    async verify(request, token) {
      const ip = clientAddress(request);
      if (!ip) return "unavailable";
      const windowId = Math.floor(Date.now() / 600000);
      const wait = await rpc(
        storage,
        "consume_lead_attempt",
        {
          bucket_key: await bucketFor(ip, windowId, rateSecret),
          window_id: windowId,
        },
        transport,
      );
      if (
        typeof wait !== "number" ||
        !Number.isInteger(wait) ||
        wait < 0 ||
        wait > 600
      )
        return "unavailable";
      if (wait > 0) return { retryAfter: wait };
      return verifyToken(token, challengeSecret, hostname, transport);
    },
  };
}
