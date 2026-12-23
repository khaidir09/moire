import { expect, it, vi } from "vitest";
import { checkAccess } from "../../scripts/access";

const origin = "https://staging.example.org";
const team = "fixture.cloudflareaccess.com";
const asset = "/_astro/site.css";
const redirect = () =>
  Response.redirect(
    "https://" + team + "/cdn-cgi/access/login/staging.example.org",
    302,
  );

it("checks anonymous pages, assets and POST without following redirects", async () => {
  const transport = vi.fn<typeof fetch>(async () => redirect());
  await checkAccess(origin, team, asset, transport);
  expect(transport).toHaveBeenCalledTimes(6);
  for (const [, options] of transport.mock.calls)
    expect(options).toMatchObject({ redirect: "manual", credentials: "omit" });
  expect(transport).toHaveBeenLastCalledWith(
    origin + "/api/leads",
    expect.objectContaining({ method: "POST", body: "{}" }),
  );
});

it("rejects an exposed API, ambiguous denial and unrelated login redirects", async () => {
  for (const response of [
    new Response(),
    new Response(null, { status: 403 }),
    Response.redirect(
      "https://other.cloudflareaccess.com/cdn-cgi/access/login/test",
    ),
    Response.redirect("https://" + team + "/other"),
  ]) {
    await expect(
      checkAccess(origin, team, asset, async (url) =>
        String(url).endsWith("/api/leads") ? response : redirect(),
      ),
    ).rejects.toThrow("/api/leads");
  }
  const transport = vi.fn<typeof fetch>();
  await expect(
    checkAccess("http://example.org", team, asset, transport),
  ).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
