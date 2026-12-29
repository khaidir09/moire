import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { findReleaseProblems } from "../../scripts/release";
import { headersFile } from "../../src/config/headers";

const origin = "https://example.org";
const key = "0xSynthetic";
let base: string;
const put = (path: string, content: string) => {
  mkdirSync(dirname(join(base, path)), { recursive: true });
  writeFileSync(join(base, path), content);
};
const page = (path: string, body = "") =>
  `<link rel="canonical" href="${origin}${path}"><script type="module" src="/_astro/a.js"></script>${body}`;
const contact = `<form data-sitekey="${key}"></form><a href="https://wa.me/6281200000000">Chat</a>`;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "moire-release-"));
  put(
    "worker.config.json",
    JSON.stringify({
      name: "agency-web",
      workersDev: false,
      previewUrls: false,
      env: { ASSETS: { type: "assets" } },
    }),
  );
  put("assets/_headers", headersFile);
  put("assets/robots.txt", `Sitemap: ${origin}/sitemap.xml`);
  put(
    "assets/sitemap.xml",
    `<loc>${origin}/</loc><loc>${origin}/kontak/</loc>`,
  );
  put("assets/index.html", page("/", "Uji pengiriman dan contoh konten"));
  put("assets/kontak/index.html", page("/kontak/", contact));
  put("assets/_astro/a.js", "export {}");
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

it("accepts a complete release build", () => {
  expect(findReleaseProblems(base, key)).toEqual([]);
});

it.each([
  ["preview copy", "assets/index.html", page("/", "Buka pratinjau formulir")],
  ["draft notice", "assets/index.html", page("/", "Privasi (draf)")],
  ["English preview copy", "assets/index.html", page("/", "Form preview")],
  ["English draft", "assets/index.html", page("/", "Privacy (draft)")],
  ["script copy", "assets/_astro/a.js", '"Isian uji sudah diterima"'],
  ["noindex", "assets/index.html", page("/", '<meta name="robots">')],
  ["inline code", "assets/index.html", page("/", "<style>a{}</style>")],
  ["wrong canonical", "assets/index.html", page("/lain/")],
  ["unlisted page", "assets/baru/index.html", page("/baru/")],
  ["closed robots", "assets/robots.txt", "Disallow: /"],
  ["missing headers", "assets/_headers", ""],
  ["staging worker", "worker.config.json", '{"name":"agency-web-staging"}'],
])("rejects %s", (_name, path, content) => {
  put(path, content);
  expect(findReleaseProblems(base, key)).not.toEqual([]);
});

it("ignores preview copy in a script that no page loads", () => {
  put("assets/_astro/unused.js", '"Isian uji sudah diterima"');
  expect(findReleaseProblems(base, key)).toEqual([]);
});

it("rejects a form without a production site key", () => {
  for (const value of [undefined, "", "1x00000000000000000000AA"])
    expect(findReleaseProblems(base, value).join()).toContain("site key");
});

it("accepts a WhatsApp-only release without a site key", () => {
  put(
    "assets/kontak/index.html",
    page("/kontak/", '<a href="https://wa.me/6281200000000">Chat</a>'),
  );
  expect(findReleaseProblems(base, undefined)).toEqual([]);
  expect(findReleaseProblems(base, key).join()).toContain("site key");
});
