import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
test("Fixture terisolasi dan binding Worker", async ({ request }) => {
  const probe = "http://127.0.0.1:15432/__probe";
  expect((await request.get(probe)).status()).toBe(405);
  const response = await request.post(probe);
  expect(response.status()).toBe(204);
  expect(await response.text()).toBe("");
  expect((await request.post("http://127.0.0.1:15433/__probe")).status()).toBe(
    503,
  );
  expect((await request.get("/__probe")).status()).toBe(404);
  expect((await request.post("/__probe")).status()).toBe(404);
});
test("Pratinjau statis", async ({ page }, info) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Ubah perhatian audiens menjadi peluang penjualan.",
    );
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 375 || width === 1440)
      await info.attach(`preview-${width}`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test("T02 menu seluler dan tautan lewati", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const key = (name: string) => page.keyboard.press(name);
  await key("Tab");
  await expect(page.getByText("Lewati ke konten utama")).toBeFocused();
  await key("Enter");
  await expect(page.locator("main")).toBeFocused();
  await key("Shift+Tab");
  const toggle = page.locator("nav summary");
  await expect(toggle).toBeFocused();
  await key("Enter");
  await key("Tab");
  await expect(page.locator("nav details [aria-current]")).toBeFocused();
  await key("Escape");
  await expect(toggle).toBeFocused();
  await key("Enter");
  await key("Tab");
  await key("Tab");
  await key("Enter");
  await expect(page).toHaveURL(/\/layanan\/?$/);
  await expect(page.locator("nav details")).not.toHaveAttribute("open");
});
test("T01 tautan lokal dan isolasi pratinjau", async ({ page, request }) => {
  expect((await request.get("/sistem-visual")).status()).toBe(404);
  await page.goto("/");
  for (const href of await page
    .locator("a")
    .evaluateAll((nodes) => nodes.map((a) => (a as HTMLAnchorElement).href))) {
    const url = new URL(href);
    if (url.origin === "https://wa.me") continue;
    if (["mailto:", "tel:"].includes(url.protocol)) continue;
    expect((await request.get(url.href)).status()).toBe(200);
    if (url.hash) await expect(page.locator(url.hash)).toHaveCount(1);
  }
});
test("T13 pembesaran CSS 200% dan CTA seluler", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const cta = page.getByRole("link", { name: "Siapkan konsultasi" });
  await expect(cta).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => (document.body.style.zoom = "2"));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
  await cta.click();
  await expect(page.locator("#konsultasi")).toBeInViewport();
});
test("Contoh visual tersedia di dev", async ({ page }) => {
  await page.goto("http://127.0.0.1:15432/sistem-visual");
  await expect(page.locator("h1")).toHaveText("Sistem visual");
});
