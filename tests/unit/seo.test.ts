import { expect, it } from "vitest";
import {
  canonical,
  indexableSite,
  robots,
  sitemap,
} from "../../src/config/seo";

const whatsapp = "6281200000000";
const publicUrl = "https://example.org";
const url = new URL(publicUrl);

it("T11 stays unindexed without an approved origin and on staging", () => {
  expect(
    indexableSite({ brand: "Contoh", publicUrl: null, whatsapp }, false),
  ).toBeUndefined();
  expect(
    indexableSite({ brand: "Contoh", publicUrl, whatsapp }, true),
  ).toBeUndefined();
  expect(robots(undefined)).toBe("User-agent: *\nDisallow: /\n");
  expect(sitemap(undefined, ["/"])).not.toContain("<loc>");
});

it("rejects an incomplete or malformed public identity", () => {
  expect(indexableSite({ brand: "Contoh", publicUrl, whatsapp }, false)).toBe(
    publicUrl,
  );
  for (const brand of [null, " "])
    expect(() => indexableSite({ brand, publicUrl, whatsapp }, false)).toThrow(
      "brand",
    );
  expect(() =>
    indexableSite({ brand: "Contoh", publicUrl, whatsapp: null }, false),
  ).toThrow("whatsapp");
  for (const value of ["http://example.org", publicUrl + "/", "example.org"])
    expect(() =>
      indexableSite({ brand: "Contoh", publicUrl: value, whatsapp }, false),
    ).toThrow("publicUrl");
});

it("FR09 uses one canonical URL form in links, robots and sitemap", () => {
  expect(canonical("/", url)).toBe("https://example.org/");
  for (const path of ["/kontak", "/kontak/"])
    expect(canonical(path, url)).toBe("https://example.org/kontak/");
  expect(robots(url)).toContain("Disallow: /api/");
  expect(robots(url)).toContain("Sitemap: https://example.org/sitemap.xml");
  expect(sitemap(url, ["/", "/kontak"]).match(/<loc>[^<]+/g)).toEqual([
    "<loc>https://example.org/",
    "<loc>https://example.org/kontak/",
  ]);
});
