import { mailConfig, notify } from "../src/server/notifications.ts";
import { validStorage } from "../src/server/supabase.ts";

const [project, id, count, confirmation, ...extra] = process.argv.slice(2);
const storage = {
  SUPABASE_URL: process.env.SUPABASE_URL ?? "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  LEAD_PRIVACY_VERSION: process.env.LEAD_PRIVACY_VERSION ?? "",
};
const mail = mailConfig(process.env);
if (
  !mail ||
  !validStorage(storage) ||
  new URL(storage.SUPABASE_URL).hostname !== project ||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    id ?? "",
  ) ||
  !/^(0|[1-9]\d{0,8})$/.test(count ?? "") ||
  confirmation !== "--confirmed-unsent" ||
  extra.length
) {
  console.error("Periksa konfigurasi dan argumen sesuai docs/RUNBOOK.md.");
  process.exitCode = 2;
} else {
  const outcome = await notify(storage, mail, id, Number(count));
  console.log(outcome);
  if (outcome !== "sent") process.exitCode = 1;
}
