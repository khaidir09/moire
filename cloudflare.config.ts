const preview = process.env.STAGING_PREVIEW === "1";
const integrated = process.env.STAGING_INTEGRATION === "1";
const staging = preview || integrated;
if (
  integrated &&
  (preview ||
    !process.env.PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    process.env.WORKER_SMOKE)
) {
  throw new Error(
    "Build integrasi membutuhkan site key dan tidak boleh memakai mode pratinjau atau fixture.",
  );
}
if (
  preview &&
  (process.env.WORKER_SMOKE || process.env.PUBLIC_TURNSTILE_SITE_KEY)
) {
  throw new Error("Pratinjau staging harus tanpa fixture dan widget.");
}

export default {
  worker: {
    name: staging ? "agency-web-staging" : "agency-web",
    workersDev: false,
    previewUrls: false,
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    env:
      process.env.WORKER_SMOKE === "1"
        ? {
            PROBE: { type: "text", value: "local-test-only" },
            RESEND_API_KEY: { type: "text", value: "synthetic-mail" },
            LEAD_FROM_EMAIL: { type: "text", value: "from@example.org" },
            LEAD_NOTIFICATION_EMAIL: { type: "text", value: "to@example.org" },
            PUBLIC_SITE_URL: {
              type: "text",
              value: "https://fixture.example.org",
            },
            SUPABASE_URL: {
              type: "text",
              value: "https://fixture.supabase.co",
            },
            SUPABASE_SERVICE_ROLE_KEY: {
              type: "text",
              value: "synthetic-storage",
            },
            LEAD_PRIVACY_VERSION: { type: "text", value: "test-only" },
            TURNSTILE_SECRET_KEY: {
              type: "text",
              value: "synthetic-challenge",
            },
            LEAD_RATE_SECRET: {
              type: "text",
              value: "synthetic-material-for-local-test-only",
            },
          }
        : {},
  },
};
