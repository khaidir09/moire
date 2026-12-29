import { expect, it } from "vitest";
import { checkLive } from "../../scripts/live";
import { securityHeaders } from "../../src/config/headers";

const origin = "https://example.org";
const paths = ["/", "/kontak/", "/privasi/"];

function site(
  override: (path: string) => Response | undefined = () => undefined,
) {
  const calls: [string, RequestInit | undefined][] = [];
  const reply = (body: string, status = 200, extra = {}) =>
    new Response(body, { status, headers: { ...securityHeaders, ...extra } });
  const transport = (async (input: string, options?: RequestInit) => {
    calls.push([input, options]);
    if (input === "http://example.org/")
      return Response.redirect(origin + "/", 301);
    const path = input.slice(origin.length);
    const changed = override(path);
    if (changed) return changed;
    if (path === "/robots.txt") return reply(`Sitemap: ${origin}/sitemap.xml`);
    if (path === "/sitemap.xml")
      return reply(paths.map((p) => `<loc>${origin}${p}</loc>`).join(""));
    if (path === "/api/leads")
      return options?.method === "POST"
        ? reply("{}", 422, { "Cache-Control": "no-store" })
        : reply("{}", 405);
    return paths.includes(path)
      ? reply(`<link rel="canonical" href="${origin}${path}">`)
      : reply("", 404);
  }) as typeof fetch;
  return { calls, transport, reply };
}

it("accepts a healthy site and sends only an empty POST", async () => {
  const { calls, transport } = site();
  expect(await checkLive(origin, transport)).toEqual([]);
  const posts = calls.filter(([, options]) => options?.method === "POST");
  expect(posts.map(([, options]) => options?.body)).toEqual(["{}"]);
  for (const [, options] of calls) expect(options?.redirect).toBe("manual");
});

it("reports missing headers, noindex, injected scripts and exposed fixtures", async () => {
  const { reply } = site();
  const canonical = `<link rel="canonical" href="${origin}/">`;
  for (const [path, response, message] of [
    ["/", () => new Response(canonical), "Content-Security-Policy"],
    ["/", () => reply(canonical + '<meta name="robots">'), "noindex"],
    [
      "/",
      () => reply(canonical + '<script defer src="https://cdn.example/a.js">'),
      "pihak ketiga",
    ],
    ["/__probe", () => reply(""), "/__probe"],
    ["/sitemap.xml", () => reply(""), "Sitemap"],
  ] as const) {
    const { transport } = site((p) => (p === path ? response() : undefined));
    expect((await checkLive(origin, transport)).join("\n")).toContain(message);
  }
});

it("rejects unsafe origins before any request", async () => {
  const { calls, transport } = site();
  for (const value of ["http://example.org", origin + "/", "example.org"])
    await expect(checkLive(value, transport)).rejects.toThrow("origin");
  expect(calls).toEqual([]);
});
