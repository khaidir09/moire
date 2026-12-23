import { securityHeaders } from "../src/config/headers.ts";

// Read-only, except for an empty POST that validation rejects before storage.
export async function checkLive(
  origin: string,
  transport: typeof fetch = fetch,
): Promise<string[]> {
  if (
    !URL.canParse(origin) ||
    new URL(origin).origin !== origin ||
    !origin.startsWith("https://")
  )
    throw new Error("Periksa origin HTTPS tanpa garis miring.");
  const problems: string[] = [];
  const expect = (condition: unknown, message: string) => {
    if (!condition) problems.push(message);
  };
  const request = (url: string, options: RequestInit = {}) =>
    transport(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      ...options,
    });
  async function open(path: string, status: number, options?: RequestInit) {
    const response = await request(origin + path, options);
    expect(
      response.status === status,
      `${path}: HTTP ${response.status}, seharusnya ${status}.`,
    );
    for (const [name, value] of Object.entries(securityHeaders))
      expect(
        response.headers.get(name) === value,
        `${path}: ${name} hilang atau berbeda.`,
      );
    return response;
  }

  const plain = await request(origin.replace("https:", "http:") + "/");
  expect(
    [301, 308].includes(plain.status) &&
      plain.headers.get("location") === origin + "/",
    "HTTP tidak dialihkan permanen ke HTTPS.",
  );

  const robots = await (await open("/robots.txt", 200)).text();
  expect(
    robots.includes(`Sitemap: ${origin}/sitemap.xml`),
    "robots.txt menutup situs.",
  );
  const sitemap = await (await open("/sitemap.xml", 200)).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  for (const path of ["/", "/kontak/", "/privasi/"])
    expect(urls.includes(origin + path), `Sitemap tidak memuat ${path}`);
  for (const url of urls) {
    if (!url.startsWith(origin + "/")) {
      problems.push(`Sitemap memuat origin lain: ${url}`);
      continue;
    }
    const path = url.slice(origin.length);
    const response = await open(path, 200);
    const html = await response.text();
    expect(
      html.includes(`rel="canonical" href="${url}"`),
      `${path}: canonical berbeda.`,
    );
    expect(
      !/name="robots"/.test(html) && !response.headers.has("x-robots-tag"),
      `${path}: noindex.`,
    );
    // Cloudflare can inject analytics at the zone level without a code change.
    expect(
      !/<script[^>]+src="?(https?:)?\/\//i.test(html),
      `${path}: memuat skrip pihak ketiga.`,
    );
  }

  await open("/pemeriksaan-halaman-hilang", 404);
  await open("/__probe", 404);
  await open("/sistem-visual", 404);
  await open("/api/leads", 405);
  const rejected = await open("/api/leads", 422, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: "{}",
  });
  expect(
    rejected.headers.get("cache-control")?.includes("no-store"),
    "/api/leads: tanpa no-store.",
  );
  return problems;
}
