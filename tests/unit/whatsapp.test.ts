import { expect, it } from "vitest";
import { whatsappLink } from "../../src/config/whatsapp";

it("FR06 builds an encoded generic link and rejects malformed numbers", () => {
  expect(whatsappLink(null)).toBeUndefined();
  const link = whatsappLink("6281200000000")!;
  const url = new URL(link.href);
  expect(url.origin + url.pathname).toBe("https://wa.me/6281200000000");
  expect([...url.searchParams.keys()]).toEqual(["text"]);
  expect(link.href).not.toMatch(/\s/);
  expect(new URL(whatsappLink("6281200000000", "en")!.href).search).toContain(
    "Hello",
  );
  expect(link.label).toBe("+62 812-0000-0000");
  for (const value of ["", "081200000000", "+6281200000000", "62812 0000 0000"])
    expect(() => whatsappLink(value)).toThrow("628");
});
