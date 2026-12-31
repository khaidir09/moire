import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
const slugs = [
  "strategi",
  "kreatif-sosial",
  "website-otomasi",
  "pertumbuhan-terpadu",
];
test("FR03 perjalanan dari katalog ke konsultasi", async ({ page }) => {
  for (const slug of slugs) {
    await page.goto("/layanan");
    const link = page.locator(`main a[href="/layanan/${slug}"]`);
    const title = await link.locator("h2").innerText();
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("h1")).toHaveText(title);
    await expect(page.locator("main h2")).toHaveText([
      "Hasil kerja",
      "Di luar cakupan",
      "Proses kerja",
    ]);
    await page.getByText("Siapkan konsultasi").click();
    await expect(page.locator("#konsultasi")).toBeInViewport();
  }
});
const routes = [
  "/layanan",
  ...slugs.map((s) => "/layanan/" + s),
  "/tentang",
  "/kontak",
  "/privasi",
].flatMap((path) => [path, "/en" + path]);
for (const path of [
  ...routes,
  "/layanan/tidak-ada",
  "/404",
  "/salah",
  "/en/salah",
]) {
  test(`T01 T13 ${path}`, async ({ page }, info) => {
    const missing = !routes.includes(path);
    const english = path.startsWith("/en/");
    const prefix = english ? "/en" : "";
    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto(path);
    expect(response?.status()).toBe(missing ? 404 : 200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    if (missing) {
      await expect(page.locator("h1")).toHaveText(
        english ? "Page not found" : "Halaman tidak ditemukan",
      );
      await expect(page.locator("main a")).toHaveCount(2);
    }
    await page.evaluate(() => document.fonts.ready);
    await expect(
      page.locator(`footer a[href="${prefix}/privasi"]`),
    ).toBeVisible();
    const company = page.locator("footer address");
    await expect(company).toContainText("CV ARKANA TRISINERGI");
    await expect(company).toContainText("Gerilya II No. 25");
    await expect(company.locator('a[href^="tel:"]')).toHaveText(
      "0882020637104",
    );
    await expect(company.locator('a[href^="mailto:"]')).toHaveText(
      "agency@polaru.id",
    );
    if (/^(\/en)?\/(layanan|tentang|kontak)$/.test(path)) {
      await expect(
        page.locator('nav a[aria-current="page"]:visible'),
      ).toHaveAttribute("href", path);
    }
    const links = await page
      // Pengalih bahasa pada 404 tetap menunjuk alamat yang sama.
      .locator(missing ? "a:not([data-language])" : "a")
      .evaluateAll((nodes) => nodes.map((a) => (a as HTMLAnchorElement).href));
    for (const href of new Set(links)) {
      const url = new URL(href);
      if (url.origin === "https://wa.me") {
        expect(url.pathname).toMatch(/^\/628\d{8,11}$/);
        expect([...url.searchParams.keys()]).toEqual(["text"]);
        continue;
      }
      if (["mailto:", "tel:"].includes(url.protocol)) {
        expect(["mailto:agency@polaru.id", "tel:+62882020637104"]).toContain(
          href,
        );
        continue;
      }
      expect(url.origin).toBe(new URL(page.url()).origin);
      if (url.pathname === new URL(page.url()).pathname && url.hash) {
        await expect(page.locator(url.hash)).toHaveCount(1);
      } else {
        expect(["/", "/en", "/en/", ...routes]).toContain(url.pathname);
        if (url.hash) {
          const target = await page.request.get(url.href);
          expect(await target.text()).toContain(
            'id="' + url.hash.slice(1) + '"',
          );
        }
      }
    }
    for (const width of [320, 375, 768, 1024, 1440, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      if (width === 1280)
        await page.evaluate(() => (document.body.style.zoom = "2"));
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (width === 375 || width === 1440)
        await info.attach(`halaman-${width}`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: "image/png",
        });
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    if (missing) {
      await page.locator(`main a[href="${prefix}/layanan"]`).click();
      await expect(page.locator("main h2")).toHaveCount(4);
    }
  });
}
