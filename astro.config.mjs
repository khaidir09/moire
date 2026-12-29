import { appendFile } from "node:fs/promises";
import { URL } from "node:url";
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import tailwind from "@tailwindcss/vite";
import { headersFile } from "./src/config/headers.ts";
import { indexableSite } from "./src/config/seo.ts";
import { site } from "./src/config/site.ts";

const staging =
  process.env.STAGING_PREVIEW === "1" ||
  process.env.STAGING_INTEGRATION === "1";

const release = process.env.RELEASE_BUILD === "1";

export default defineConfig({
  site: indexableSite(site, staging || !release),
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  // External files only, so the CSP needs no unsafe-inline or hashes.
  build: { inlineStylesheets: "never" },
  integrations: [
    mdx(),
    {
      name: "security-headers",
      hooks: {
        "astro:build:done": ({ dir }) =>
          appendFile(new URL("_headers", dir), "\n" + headersFile),
      },
    },
    {
      name: "local-worker-probe",
      hooks: {
        "astro:config:setup"({ command, injectRoute }) {
          if (command === "dev") {
            injectRoute({
              pattern: "/sistem-visual",
              entrypoint: "./src/components/VisualPreview.astro",
              prerender: true,
            });
          }
          if (command === "dev" && process.env.WORKER_SMOKE) {
            injectRoute({
              pattern: "/__probe",
              entrypoint: "./tests/integration/probe.mjs",
              prerender: false,
            });
          }
        },
      },
    },
  ],
  vite: { plugins: [tailwind()], build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
