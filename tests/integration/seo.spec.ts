import { test, expect } from "@playwright/test";

test("FR09 T11 preview metadata is unique and closed to crawlers", async ({
  request,
}) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toBe("User-agent: *\nDisallow: /\n");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("xml");
  expect(await sitemap.text()).not.toContain("<loc>");

  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const paths = [
    "/",
    "/layanan",
    "/layanan/strategi",
    "/layanan/kreatif-sosial",
    "/layanan/website-otomasi",
    "/layanan/pertumbuhan-terpadu",
    "/tentang",
    "/kontak",
    "/privasi",
  ].flatMap((path) => [path, "/en" + path]);
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    expect(html).toContain('name="robots" content="noindex,nofollow"');
    expect(html).not.toContain('rel="canonical"');
    expect(html).toMatch(/<title>[^<]+ · POLARU<\/title>/);
    expect(html).toContain(
      path.startsWith("/en") ? "Internal preview" : "Pratinjau internal",
    );
    titles.add(html.match(/<title>([^<]+)/)![1]);
    descriptions.add(html.match(/name="description" content="([^"]+)/)![1]);
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
});
