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
