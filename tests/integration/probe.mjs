import { env } from "cloudflare:workers";
import { notify, mailConfig } from "../../src/server/notifications.ts";
export async function ALL({ request }) {
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (
    request.headers.get("X-Probe") === "notification" &&
    env.PROBE === "local-test-only"
  ) {
    const calls = [];
    const outcome = await notify(
      env,
      mailConfig(env),
      "550e8400-e29b-41d4-a716-446655440000",
      0,
      async (url, options) => {
        calls.push(String(url).split("/").pop());
        if (
          !options.signal ||
          new globalThis.Request(url, options).redirect !== "manual"
        )
          return Response.json(null);
        if (calls.length === 1) return Response.json(1);
        if (calls.length === 2) return new Response(null, { status: 422 });
        return Response.json(JSON.parse(options.body).outcome === "failed");
      },
    );
    return Response.json({ outcome, calls });
  }
  return new Response(null, {
    status: env.PROBE === "local-test-only" ? 204 : 503,
  });
}
