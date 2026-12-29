import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { createGate } from "../../src/server/protection";
import { handleLead } from "../../src/features/leads/request";
import { sql } from "./database";

const site = "https://contact.example.org";
const script = readFileSync("scripts/staging-duplicates.js", "utf8");

for (const reusable of [false, true]) {
  test(
    reusable
      ? "T05 console check stops when a used token is accepted"
      : "T05 T06 console check creates one lead and one notification",
    async ({ page }) => {
      const start = Math.ceil(Date.now() / 600000) * 600000;
      await page.clock.install({ time: start + 5000 });
      await page.route("https://challenges.cloudflare.com/**", (route) =>
        route.fulfill({
          contentType: "application/javascript",
          body: `let n=0;window.turnstile={render(el,o){
            setTimeout(()=>o.callback([++n,o.action,Date.now()].join('.')),0);
            return String(n)},remove(){}};`,
        }),
      );
      const used = new Set<string>();
      const hits = new Map<number, number>();
      let emails = 0;
      let submissionId = "";
      await page.route("**/api/leads", async (route) => {
        const now = await page.evaluate(() => Date.now());
        const gate = createGate(
          {
            PUBLIC_SITE_URL: site,
            SUPABASE_URL: "https://fixture.supabase.co",
            SUPABASE_SERVICE_ROLE_KEY: "synthetic-storage",
            LEAD_PRIVACY_VERSION: "v1",
            RESEND_API_KEY: "synthetic-mail",
            LEAD_FROM_EMAIL: "from@example.org",
            LEAD_NOTIFICATION_EMAIL: "to@example.org",
            LEAD_RATE_SECRET: "local-synthetic-rate-material-only",
            TURNSTILE_SECRET_KEY: "synthetic-turnstile",
          },
          async (url, options) => {
            const target = new URL(String(url));
            if (target.hostname === "api.resend.com") {
              emails++;
              return Response.json({ id: "synthetic-message" });
            }
            if (target.hostname === "challenges.cloudflare.com") {
              const token = (options!.body as URLSearchParams).get("response")!;
              const [, action, issued] = token.split(".");
              const invalid =
                (!reusable && used.has(token)) || now - Number(issued) > 300000;
              used.add(token);
              return Response.json(
                invalid
                  ? { success: false, "error-codes": ["timeout-or-duplicate"] }
                  : { success: true, action, hostname: "contact.example.org" },
              );
            }
            const body = JSON.parse(String(options!.body));
            const query = (call: string) =>
              Response.json(
                JSON.parse(
                  sql(
                    "set role service_role; select to_json(" +
                      call +
                      ") from (select :'body'::jsonb b) input;",
                    body,
                  ) || "null",
                ),
              );
            switch (target.pathname.split("/").pop()) {
              case "consume_lead_attempt": {
                const id = Math.floor(now / 600000);
                hits.set(id, (hits.get(id) ?? 0) + 1);
                return Response.json(hits.get(id)! > 5 ? 300 : 0);
              }
              case "capture_lead":
                submissionId = body.payload.submissionId;
                return query(
                  "public.capture_lead(b->'payload',b->>'policy_version')",
                );
              case "claim_lead_notification":
                return query(
                  "public.claim_lead_notification((b->>'lead_id')::uuid,(b->>'expected_attempt')::integer)",
                );
              case "finish_lead_notification":
                return query(
                  "public.finish_lead_notification((b->>'lead_id')::uuid,(b->>'attempt')::integer,b->>'outcome')",
                );
            }
            throw Error("Unexpected provider");
          },
        );
        const response = await handleLead(
          new Request(site + "/api/leads", {
            method: "POST",
            body: route.request().postData(),
            headers: {
              Origin: site,
              "Content-Type": "application/json",
              "CF-Connecting-IP": "192.0.2.3",
            },
          }),
          gate,
        );
        await route.fulfill({
          status: response.status,
          contentType: "application/json",
          body: await response.text(),
        });
      });
      await page.goto("http://127.0.0.1:15432/kontak", {
        waitUntil: "networkidle",
      });
      await expect(
        page.locator("#konsultasi button[type=submit]"),
      ).toBeEnabled();
      await page.evaluate(script);
      const panel = page.locator("#uji-t06");
      await panel.getByRole("button").click();
      if (reusable) {
        await expect(panel).toContainText("FAIL T05 token dipakai ulang");
        await expect(panel).toContainText("BERHENTI");
      } else {
        await expect(panel).toContainText("PASS T05 token dipakai ulang");
        await expect(panel).toContainText("Menunggu token kedaluwarsa");
        await page.clock.fastForward(600000);
        await expect(panel).toContainText("SELESAI");
        await expect(panel.locator("pre")).toContainText(
          "PASS T06 tiga permintaan paralel · 200 OK, 200 OK, 201 OK",
        );
        await expect(panel.locator("pre")).toContainText("409 CONFLICT");
        await expect(panel.locator("pre")).toContainText(
          "PASS T05 token kedaluwarsa",
        );
        await expect(panel.locator("pre")).toContainText(
          "PASS T05 action salah",
        );
        expect([...hits.values()]).toEqual([5, 2]);
      }
      expect(emails).toBe(1);
      expect(
        sql(
          "select count(*), min(notification_status), min(message) from public.leads where submission_id=(:'body'::jsonb->>'id')::uuid;",
          { id: submissionId },
        ),
      ).toBe("1|sent|Data sintetis untuk pengujian T06.");
    },
  );
}
