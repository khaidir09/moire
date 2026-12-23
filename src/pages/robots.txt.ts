import type { APIRoute } from "astro";
import { robots } from "../config/seo";

export const prerender = true;
export const GET: APIRoute = ({ site }) =>
  new Response(robots(site), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
