import { readFileSync } from "node:fs";
import { validStorage } from "../src/server/supabase.ts";
import { mailConfig } from "../src/server/notifications.ts";
import inventory from "../docs/staging.example.json" with { type: "json" };

const fields = { ...inventory.build, ...inventory.worker };
function check(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return ["JSON"];
  const errors: string[] = [];
  if (Object.keys(input).some((key) => !Object.hasOwn(fields, key)))
    errors.push("kolom di luar templat");
  const values = { ...fields };
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value !== "string" || !value || value.trim() !== value)
      errors.push(key);
    else values[key] = value;
  }
  const site = values.PUBLIC_SITE_URL;
  if (
    !URL.canParse(site) ||
    new URL(site).protocol !== "https:" ||
    ![new URL(site).origin, new URL(site).origin + "/"].includes(site)
  )
    errors.push("PUBLIC_SITE_URL");
  if (
    !validStorage({ ...values, SUPABASE_SERVICE_ROLE_KEY: "synthetic-storage" })
  )
    errors.push("SUPABASE_URL / LEAD_PRIVACY_VERSION");
  if (!mailConfig({ ...values, RESEND_API_KEY: "synthetic-mail" }))
    errors.push("LEAD_FROM_EMAIL / LEAD_NOTIFICATION_EMAIL");
  return [...new Set(errors)];
}

if (process.argv[2] === "--template") {
  process.stdout.write(JSON.stringify(fields, null, 2) + "\n");
} else {
  try {
    const errors = check(JSON.parse(readFileSync(0, "utf8")));
    if (errors.length) {
      process.stderr.write("Periksa " + errors.join(", ") + "\n");
      process.exitCode = 1;
    } else
      process.stdout.write(
        "Format masukan nonrahasia valid. Akses dan penyedia belum diuji.\n",
      );
  } catch {
    process.stderr.write("Masukan JSON tidak dapat dibaca.\n");
    process.exitCode = 1;
  }
}
