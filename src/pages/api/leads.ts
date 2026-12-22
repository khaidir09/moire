import { env } from "cloudflare:workers";
import { createGate } from "../../server/protection";
import type { APIRoute } from "astro";
import { handleLead } from "../../features/leads/request";

export const prerender = false;
export const ALL: APIRoute = ({ request }) =>
  handleLead(request, createGate(env));
