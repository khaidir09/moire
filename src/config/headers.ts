const turnstile = "https://challenges.cloudflare.com";

// HSTS is added only after the production domain is verified (D01).
export const securityHeaders = {
  "Content-Security-Policy": [
    "default-src 'self'",
    `script-src 'self' ${turnstile}`,
    "style-src 'self'",
    `frame-src ${turnstile}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(), payment=()",
};

// Cloudflare applies _headers to static assets only, never to Worker responses.
export const headersFile =
  "/*\n" +
  Object.entries(securityHeaders)
    .map(([name, value]) => `  ${name}: ${value}\n`)
    .join("");
