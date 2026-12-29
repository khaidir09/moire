export type StorageConfig = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  LEAD_PRIVACY_VERSION: string;
};
export function validStorage(config: StorageConfig) {
  const {
    SUPABASE_URL: origin,
    SUPABASE_SERVICE_ROLE_KEY: key,
    LEAD_PRIVACY_VERSION: version,
  } = config;
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(origin) ||
    !key?.trim() ||
    !version?.trim() ||
    version.length > 64
  )
    return false;
  return true;
}

export async function rpc(
  config: StorageConfig,
  name:
    | "capture_lead"
    | "consume_lead_attempt"
    | "claim_lead_notification"
    | "finish_lead_notification",
  body: unknown,
  transport: typeof fetch = fetch,
): Promise<unknown> {
  if (!validStorage(config)) return null;
  const { SUPABASE_URL: origin, SUPABASE_SERVICE_ROLE_KEY: key } = config;
  const response = await transport(new URL("/rest/v1/rpc/" + name, origin), {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(4000),
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: "Bearer " + key,
    },
    body: JSON.stringify(body),
  });
  return response.status === 200 ? response.json() : null;
}
