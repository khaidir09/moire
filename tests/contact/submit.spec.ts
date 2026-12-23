import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { connect, sql } from "./database";

const url = "http://127.0.0.1:15432/kontak";
async function prepare(page: Page, first = "callback", target = url) {
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 let n=0;
 window.turnstile={
 render(el,options){
 if(options.action!=='lead_submit'||options.sitekey!=='synthetic-local-widget') throw Error('Unexpected widget');
 const count=++n;
 options['before-interactive-callback']();
 el.dataset.size=options.size;
 const btn=document.createElement('button');
 btn.type='button';
 btn.textContent='Verifikasi uji';
 btn.onclick=()=>{
 if(count===1 && /^\\d{6}$/.test('${first}')) {
   if(options.retry!=='never') throw Error('Unexpected automatic retry');
   btn.textContent='Pemecahan masalah';
   options['error-callback']('${first}');
 } else options[count===1?'${first}':'callback']('synthetic-'+count);
 };
 el.append(btn);
 return String(count);
 },
 remove(){document.querySelector('#challenge').replaceChildren()}
 };`,
    }),
  );
  await page.goto(target);
  const button = page.locator("#konsultasi button[type=submit]");
  await expect(button).toHaveText("Kirim isian uji");
  await expect(button).toBeEnabled();
  await page.locator("#nama").fill("Contoh");
  await page.locator("#email").fill("sample@example.com");
  await page.locator("#layanan").selectOption("strategi");
  await page.locator("#pesan").fill("Diskusi strategi pemasaran");
  await page.locator("#privasi").check();
  return {
    button,
    widget: page.getByRole("button", { name: "Verifikasi uji" }),
    status: page.getByRole("status"),
  };
}

for (const lost of [false, true]) {
  test(
    lost
      ? "T06 T08 lost response and failed mail preserve one lead"
      : "T03 T13 verified submission persists before success",
    async ({ page }, info) => {
      await page.setViewportSize({ width: 375, height: 850 });
      const api = await connect(page, lost);
      const { button, widget, status } = await prepare(page);
      const payloads: Array<{ submissionId: string; turnstileToken: string }> =
        [];
      page.on("request", (r) => {
        if (r.url().endsWith("/api/leads")) payloads.push(r.postDataJSON());
      });
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toBeDisabled();
      await expect(widget).toBeVisible();
      await page
        .locator("form")
        .evaluate((form: HTMLFormElement) => form.requestSubmit());
      await expect(widget).toHaveCount(1);
      await page.keyboard.press("Tab");
      await expect(widget).toBeFocused();
      await page.keyboard.press("Enter");
      if (lost) {
        await expect(status).toContainText("belum terkonfirmasi");
        await expect(page.locator("#pesan")).toHaveValue(
          "Diskusi strategi pemasaran",
        );
        await button.click();
        await widget.click();
      }
      await expect(status).toContainText("sudah diterima");
      await expect(status).toBeFocused();
      await expect(button).toBeHidden();
      expect(api.results).toEqual(lost ? [201, 200] : [201]);
      expect(api.emailCount()).toBe(1);
      expect(new Set(payloads.map((p) => p.submissionId)).size).toBe(1);
      expect(new Set(payloads.map((p) => p.turnstileToken)).size).toBe(
        payloads.length,
      );
      expect(
        sql(
          "select notification_status, notification_attempts, service_interest, source_path from public.leads where submission_id=(:'body'::jsonb->>'submissionId')::uuid;",
          payloads[0],
        ),
      ).toBe((lost ? "failed" : "sent") + "|1|strategi|/kontak");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(375);
      await info.attach("berhasil", {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });
      expect(
        (await new AxeBuilder({ page }).include("#konsultasi").analyze())
          .violations,
      ).toEqual([]);
    },
  );
}

test("T04 T05 T07 T14 recover from expiry, validation, outage and cooldown", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 760 });
  const { button, widget, status } = await prepare(page, "expired-callback");
  const codes = [422, 403, 503, 429, 409, 413];
  const ids: string[] = [];
  await page.route("**/api/leads", (route) => {
    ids.push(route.request().postDataJSON().submissionId);
    return route.fulfill({
      status: codes.shift(),
      headers: { "Retry-After": "1" },
      json: { ok: false, fieldErrors: { email: "invalid" } },
    });
  });
  async function attempt() {
    await button.click();
    await widget.click();
  }
  await attempt();
  await expect(status).toContainText("tidak selesai");
  expect(ids).toHaveLength(0);
  await attempt();
  await expect(page.locator("#errors")).toBeFocused();
  await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
  await page.locator("#errors a").click();
  await expect(page.locator("#email")).toBeFocused();
  await page.locator("#email").fill("other@example.com");
  await attempt();
  await expect(status).toContainText("ditolak");
  expect(ids[0]).not.toBe(ids[1]);
  await attempt();
  await expect(status).toContainText("belum terkonfirmasi");
  await info.attach("pemulihan", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
  await attempt();
  await expect(button).toBeDisabled();
  await expect(button).toBeEnabled();
  await attempt();
  await expect(button).toHaveText("Kirim sebagai permintaan baru");
  await attempt();
  await expect(status).toContainText("terlalu besar");
  expect(ids[4]).not.toBe(ids[5]);
  await expect(page.locator("#email")).toHaveValue("other@example.com");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("T05 T07 script failure recovers and unconfigured Worker refuses capture", async ({
  page,
}) => {
  const { button, widget, status } = await prepare(
    page,
    "callback",
    url.replace("15432", "15433"),
  );
  await page.route(
    "https://challenges.cloudflare.com/**",
    (route) => route.abort(),
    { times: 1 },
  );
  await button.click();
  await expect(status).toContainText("Verifikasi tidak selesai");
  await expect(button).toBeEnabled();
  await button.click();
  const response = page.waitForResponse((r) => r.url().endsWith("/api/leads"));
  await widget.click();
  expect((await response).status()).toBe(503);
  await expect(status).toContainText("belum terkonfirmasi");
  await expect(page.locator("#email")).toHaveValue("sample@example.com");
  await expect(page.locator("#privasi")).toBeChecked();
  await expect(button).toBeEnabled();
});

test("Turnstile guides the user and recovers from an interactive timeout before posting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 921, height: 642 });
  const { button, widget, status } = await prepare(page, "timeout-callback");
  let posts = 0;
  await page.route("**/api/leads", (route) => {
    posts++;
    return route.fulfill({
      status: 201,
      json: { ok: true, requestId: "test" },
    });
  });
  await button.click();
  await expect(status).toContainText("Centang kotak");
  await expect(page.locator("#challenge")).toHaveAttribute(
    "data-size",
    "normal",
  );
  await widget.click();
  await expect(status).toContainText("waktu habis");
  expect(posts).toBe(0);
  await expect(page.locator("#pesan")).toHaveValue(
    "Diskusi strategi pemasaran",
  );
  await button.click();
  await widget.click();
  await expect(status).toContainText("sudah diterima");
  expect(posts).toBe(1);
});

for (const code of ["300030", "600010"]) {
  test(
    "Turnstile " +
      code +
      " unlocks the form immediately and allows a fresh challenge",
    async ({ page }) => {
      const { button, widget, status } = await prepare(page, code);
      let posts = 0;
      await page.route("**/api/leads", (route) => {
        posts++;
        return route.fulfill({
          status: 201,
          json: { ok: true, requestId: "test" },
        });
      });
      await button.click();
      await widget.click();
      await expect(status).toContainText(code);
      await expect(status).toContainText("emulasi perangkat");
      await expect(
        page.getByText("Pemecahan masalah", { exact: true }),
      ).toBeVisible();
      await expect(button).toBeEnabled();
      await expect(page.locator("#pesan")).toHaveValue(
        "Diskusi strategi pemasaran",
      );
      await expect(page.locator("#privasi")).toBeChecked();
      expect(posts).toBe(0);
      await button.click();
      await expect(
        page.getByText("Pemecahan masalah", { exact: true }),
      ).toHaveCount(0);
      await widget.click();
      await expect(status).toContainText("sudah diterima");
      expect(posts).toBe(1);
    },
  );
}
