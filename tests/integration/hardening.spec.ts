import { test, expect, type Page, type Request } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { gzipSync } from "node:zlib";
import { securityHeaders } from "../../src/config/headers";

const routes = [
  "/",
  "/layanan/",
  "/layanan/strategi/",
  "/tentang/",
  "/kontak/",
  "/privasi/",
  "/en/",
  "/en/kontak/",
];
const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function violations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(wcag).analyze();
  return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
}

test("Security headers cover static assets and Worker responses", async ({
  request,
}) => {
  const css = (await (await request.get("/")).text()).match(
    /href="(\/_astro\/[^"]+\.css)"/,
  )![1];
  const responses = [
    ...(await Promise.all(
      [...routes, "/robots.txt", css].map((path) => request.get(path)),
    )),
    await request.get("/salah"),
    await request.get("/api/leads"),
    await request.post("/api/leads", { data: {} }),
  ];
  for (const response of responses)
    for (const [name, value] of Object.entries(securityHeaders))
      expect(response.headers()[name.toLowerCase()], response.url()).toBe(
        value,
      );
  expect(responses.at(-1)!.headers()["cache-control"]).toContain("no-store");
  expect((await request.get(css)).headers()["cache-control"]).toBe(
    "public, max-age=31536000, immutable",
  );
});

test("CSP blocks injected inline script without breaking pages", async ({
  page,
}) => {
  const blocked: string[] = [];
  await page.exposeFunction("reportBlocked", (value: string) =>
    blocked.push(value),
  );
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (event) =>
      (
        window as unknown as { reportBlocked(value: string): void }
      ).reportBlocked(event.effectiveDirective + " " + event.blockedURI),
    ),
  );
  for (const path of [...routes, "/salah"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() =>
        document.fonts.check('16px "Manrope Variable"'),
      ),
    ).toBe(true);
  }
  expect(blocked).toEqual([]);
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "document.documentElement.dataset.injected = '1'";
    document.head.append(script);
  });
  await expect.poll(() => blocked).toEqual(["script-src-elem inline"]);
  await expect(page.locator("html")).not.toHaveAttribute("data-injected");
});

test("T12 no third-party request, cookie or storage without consent", async ({
  page,
  context,
}) => {
  const origins = new Set<string>();
  page.on("request", (request) => origins.add(new URL(request.url()).origin));
  for (const path of routes) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(
      await page.evaluate(() => localStorage.length + sessionStorage.length),
    ).toBe(0);
  }
  expect([...origins]).toEqual([new URL(page.url()).origin]);
  expect(await context.cookies()).toEqual([]);
});

test("Core routes stay within the PRD transfer budgets", async ({
  page,
}, info) => {
  const sizes: Record<string, { js: number; total: number }> = {};
  let loaded: Request[] = [];
  page.on("request", (request) => loaded.push(request));
  for (const path of routes) {
    loaded = [];
    await page.goto(path, { waitUntil: "networkidle" });
    const size = { js: 0, total: 0 };
    for (const request of loaded) {
      const body = await (await page.request.get(request.url())).body();
      const type = request.resourceType();
      const bytes = type === "font" ? body.length : gzipSync(body).length;
      size.total += bytes;
      if (type === "script") size.js += bytes;
    }
    expect(size.js).toBeGreaterThan(0);
    expect(size.js).toBeLessThanOrEqual(100 * 1024);
    expect(size.total).toBeLessThanOrEqual(800 * 1024);
    sizes[path] = size;
  }
  await info.attach("transfer-sizes", {
    body: JSON.stringify(sizes, null, 2),
    contentType: "application/json",
  });
});

test("FR13 WCAG 2.2 AA rules on interactive states", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of [...routes, "/salah"]) {
    await page.goto(path);
    expect(await violations(page), path).toEqual([]);
    await page.locator("nav summary").click();
    expect(await violations(page), path + " menu").toEqual([]);
  }
  await page.goto("/#faq");
  for (const item of await page.locator("#faq summary").all())
    await item.click();
  expect(await violations(page), "faq").toEqual([]);
  await page.goto("/kontak/");
  await page.getByRole("button", { name: "Periksa isian" }).click();
  await expect(page.locator("#errors")).toBeFocused();
  expect(await violations(page), "errors").toEqual([]);
});

test("FR13 focus outlines contrast with their surroundings", async ({
  page,
}) => {
  const weak: string[] = [];
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of [...routes, "/salah"]) {
      await page.goto(path);
      await page.keyboard.press("Tab");
      const count = await page.locator("a, button, input, summary").count();
      for (let i = 0; i < count; i++) {
        const result = await page.evaluate(() => {
          const canvas = document.createElement("canvas").getContext("2d", {
            willReadFrequently: true,
          })!;
          const rgba = (color: string) => {
            canvas.clearRect(0, 0, 1, 1);
            canvas.fillStyle = color;
            canvas.fillRect(0, 0, 1, 1);
            return [...canvas.getImageData(0, 0, 1, 1).data];
          };
          const luminance = (color: number[]) => {
            const [r, g, b] = color.slice(0, 3).map((value) => {
              const c = value / 255;
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const style = getComputedStyle(element);
          let parent = element.parentElement;
          while (
            parent &&
            rgba(getComputedStyle(parent).backgroundColor)[3] < 255
          )
            parent = parent.parentElement;
          const [a, b] = [
            luminance(rgba(style.outlineColor)),
            luminance(
              rgba(parent ? getComputedStyle(parent).backgroundColor : "white"),
            ),
          ].sort((x, y) => y - x);
          return {
            name: element.textContent?.trim() || element.id,
            visible:
              style.outlineStyle !== "none" &&
              parseFloat(style.outlineWidth) >= 2,
            ratio: (a + 0.05) / (b + 0.05),
          };
        });
        if (result && (!result.visible || result.ratio < 3))
          weak.push(`${path} ${width} ${result.name} ${result.ratio}`);
        await page.keyboard.press("Tab");
      }
    }
  }
  expect([...new Set(weak)]).toEqual([]);
});

test("FR13 text spacing overrides do not clip content", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of routes) {
    await page.goto(path);
    // Constructed sheets are not subject to style-src, unlike an injected tag.
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}",
      );
      document.adoptedStyleSheets = [sheet];
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
