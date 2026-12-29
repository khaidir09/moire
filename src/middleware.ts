import { defineMiddleware } from "astro:middleware";
import { securityHeaders } from "./config/headers";

// Covers the 404 page and /api/leads. Static assets use the _headers file.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  for (const [name, value] of Object.entries(securityHeaders)) {
    // The dev server relies on inline styles and scripts for hot reload.
    if (import.meta.env.DEV && name === "Content-Security-Policy") continue;
    response.headers.set(name, value);
  }
  return response;
});
