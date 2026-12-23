import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import template from "../../docs/staging.example.json";
import { createGate } from "../../src/server/protection";

it("keeps staging inert and separates build inputs from Worker secrets", () => {
  const keys = Object.values(template).flatMap(Object.keys);
  const expected = readFileSync(".env.example", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split("=")[0])
    .filter(
      (key) => !["PUBLIC_GA_MEASUREMENT_ID", "PUBLIC_CLARITY_ID"].includes(key),
    );
  expect(keys.sort()).toEqual(expected.sort());
  expect(Object.keys(template.build)).toEqual(["PUBLIC_TURNSTILE_SITE_KEY"]);
  expect(Object.keys(template.secrets).sort()).toEqual([
    "LEAD_RATE_SECRET",
    "RESEND_API_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "TURNSTILE_SECRET_KEY",
  ]);
  for (const group of Object.values(template))
    expect(Object.values(group).every((value) => value === "")).toBe(true);
  expect(
    createGate({ ...template.worker, ...template.secrets }),
  ).toBeUndefined();
});

import { spawnSync } from "node:child_process";

function preflight(input: string, ...args: string[]) {
  return spawnSync(
    process.execPath,
    ["--experimental-strip-types", "scripts/check-staging.ts", ...args],
    { input, encoding: "utf8", timeout: 5000 },
  );
}

it("generates only non-secret fields and rejects an empty inventory", () => {
  const result = preflight("", "--template");
  expect(JSON.parse(result.stdout)).toEqual({
    ...template.build,
    ...template.worker,
  });
  expect(preflight(result.stdout).status).toBe(1);
});

it("checks synthetic inputs offline without echoing unexpected data", () => {
  const values = {
    PUBLIC_SITE_URL: "https://staging.example.org",
    PUBLIC_TURNSTILE_SITE_KEY: "synthetic-widget",
    SUPABASE_URL: "https://fixture.supabase.co",
    LEAD_PRIVACY_VERSION: "test",
    LEAD_FROM_EMAIL: "from@example.org",
    LEAD_NOTIFICATION_EMAIL: "to@example.org",
  };
  expect(preflight(JSON.stringify(values)).status).toBe(0);
  for (const patch of [
    { PUBLIC_SITE_URL: "https://staging.example.org/path" },
    { SUPABASE_URL: "https://example.org" },
    { LEAD_PRIVACY_VERSION: "a".repeat(65) },
    { LEAD_FROM_EMAIL: "bad" },
    { PUBLIC_TURNSTILE_SITE_KEY: " " },
    { RESEND_API_KEY: "hidden-marker" },
    { WORKER_SMOKE: "1" },
  ]) {
    const result = preflight(JSON.stringify({ ...values, ...patch }));
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).not.toContain("hidden-marker");
  }
  expect(preflight("{").status).toBe(1);
});
