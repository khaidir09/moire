import type { APIRoute } from "astro";
import { sitemap } from "../config/seo";
import { getServices } from "../content/services-data";

export const prerender = true;
export const GET: APIRoute = async ({ site }) => {
  const services = (await getServices("id")).map(({ id }) => "/layanan/" + id);
  return new Response(
    sitemap(
      site,
      ["/", "/layanan", ...services, "/tentang", "/kontak", "/privasi"].flatMap(
        (path) => [path, "/en" + path],
      ),
    ),
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
