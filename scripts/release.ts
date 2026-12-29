import { existsSync, globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { headersFile } from "../src/config/headers.ts";

export const inlineCode = /<style|<script(?![^>]*\ssrc=)|\sstyle=|\son[a-z]+=/i;

// Wording that is only true before launch. Extend it when preview copy is added.
const previewCopy = [
  /pratinjau/i,
  /\bdraf\b/i,
  /\b(isian|sistem) uji\b/i,
  /\bdata contoh\b/i,
  /\bcontoh isian\b/i,
  /\busulan\b/i,
  /\bmasih (dalam pen|di)injau/i,
  /\bbelum (ditetapkan|dikonfirmasi|tersedia)\b/i,
  /\bpreview\b/i,
  /\bdraft\b/i,
  /\btest (entry|system|submission)\b/i,
  /\bsample (data|contact)\b/i,
  /\bproposed\b/i,
  /\bunder review\b/i,
  /\bnot (been (set|confirmed)|available yet)\b/i,
];

export function findReleaseProblems(
  base: string,
  sitekey: string | undefined,
): string[] {
  const problems: string[] = [];
  const read = (path: string) =>
    existsSync(base + path) ? readFileSync(base + path, "utf8") : "";
  const expect = (condition: unknown, message: string) => {
    if (!condition) problems.push(message);
  };

  const worker = JSON.parse(read("/worker.config.json") || "{}");
  expect(worker.name === "agency-web", "Nama Worker bukan agency-web.");
  expect(
    worker.workersDev === false && worker.previewUrls === false,
    "workers.dev atau URL pratinjau aktif.",
  );
  expect(
    Object.keys(worker.env ?? {}).join() === "ASSETS",
    "Build memuat binding selain ASSETS.",
  );
  expect(read("/assets/_headers").endsWith(headersFile), "_headers berbeda.");

  const contact = read("/assets/kontak/index.html");
  // Cloudflare's public test keys start with 1x, 2x or 3x.
  if (sitekey)
    expect(
      sitekey.startsWith("0x") && contact.includes(`data-sitekey="${sitekey}"`),
      "Kontak tidak memakai site key Turnstile produksi.",
    );
  // Without a key the site launches with WhatsApp as the only contact channel.
  else expect(!/<form|data-sitekey/.test(contact), "Formulir tanpa site key.");
  expect(
    contact.includes('href="https://wa.me/628'),
    "Kontak tidak memuat tautan WhatsApp.",
  );

  const sitemap = read("/assets/sitemap.xml");
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  expect(listed.length, "Sitemap kosong. Isi publicUrl (D01).");
  const origin = listed.length ? new URL(listed[0]).origin : "";
  expect(
    read("/assets/robots.txt").includes(`Sitemap: ${origin}/sitemap.xml`),
    "robots.txt masih menutup situs.",
  );

  const pages = globSync("**/*.html", { cwd: base + "/assets" }).map(
    (file) => "/" + file,
  );
  const urls = pages.map((page) => origin + page.replace(/index\.html$/, ""));
  for (const url of listed)
    expect(urls.includes(url), `Sitemap memuat halaman yang hilang: ${url}`);
  pages.forEach((page, index) => {
    const html = read("/assets" + page);
    expect(!inlineCode.test(html), `${page} memuat kode inline.`);
    // Without an origin every page fails for the reason reported above.
    if (!origin) return;
    expect(listed.includes(urls[index]), `${page} tidak ada di sitemap.`);
    expect(!/name="robots"/.test(html), `${page} masih noindex.`);
    expect(
      html.includes(`rel="canonical" href="${urls[index]}"`),
      `${page} tanpa canonical yang benar.`,
    );
  });

  // Astro also emits scripts of components that no page renders. Skip those.
  const scripts = globSync("_astro/*.js", { cwd: base + "/assets" }).map(
    (file) => "/" + file,
  );
  const loaded = scripts.filter((script) =>
    [...pages, ...scripts].some(
      (file) =>
        file !== script && read("/assets" + file).includes(basename(script)),
    ),
  );
  for (const file of [...pages, ...loaded]) {
    const found = previewCopy
      .map((pattern) => read("/assets" + file).match(pattern)?.[0])
      .filter(Boolean);
    expect(
      !found.length,
      `${file} memuat teks sebelum rilis: ${found.join(", ")}`,
    );
  }
  return problems;
}
