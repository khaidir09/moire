import assert from "node:assert/strict";
import { readFileSync, existsSync, globSync } from "node:fs";
import { headersFile } from "../src/config/headers.ts";

const base = ".cloudflare/output/v1/workers/default";
const worker = JSON.parse(readFileSync(base + "/worker.config.json", "utf8"));
assert.equal(worker.name, "agency-web-staging");
assert.equal(worker.workersDev, false);
assert.equal(worker.previewUrls, false);
assert.deepEqual(worker.domains ?? [], []);
assert.deepEqual(worker.triggers ?? [], []);
assert.deepEqual(Object.keys(worker.env), ["ASSETS"]);
assert.equal(worker.env.ASSETS.type, "assets");
const contact = readFileSync(base + "/assets/kontak/index.html", "utf8");
const integrated = process.argv.includes("--integration");
if (integrated) {
  const sitekey = process.env.PUBLIC_TURNSTILE_SITE_KEY;
  assert.ok(sitekey && contact.includes(`data-sitekey="${sitekey}"`));
  assert.match(contact, /Uji pengiriman/);
} else {
  assert.match(contact, /Pratinjau formulir/);
  assert.doesNotMatch(contact, /data-sitekey=/);
}
assert.match(contact, /<meta name="robots" content="noindex,nofollow"/);
assert.doesNotMatch(contact, /rel="canonical"/);
assert.equal(
  readFileSync(base + "/assets/robots.txt", "utf8"),
  "User-agent: *\nDisallow: /\n",
);
assert.doesNotMatch(
  readFileSync(base + "/assets/sitemap.xml", "utf8"),
  /<loc>/,
);
assert.ok(
  readFileSync(base + "/assets/_headers", "utf8").endsWith(headersFile),
);
for (const file of globSync(base + "/assets/**/*.html"))
  assert.doesNotMatch(
    readFileSync(file, "utf8"),
    /<style|<script(?![^>]*\ssrc=)|\sstyle=|\son[a-z]+=/i,
    file,
  );
for (const path of ["__probe", "sistem-visual"]) {
  assert.ok(!existsSync(base + "/assets/" + path));
}
process.stdout.write(
  integrated
    ? "Build integrasi lokal dengan widget, tanpa secrets.\n"
    : "Build staging lokal tanpa rute publik dan binding integrasi. Cloudflare Access belum diuji.\n",
);
