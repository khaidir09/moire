import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import tailwind from "@tailwindcss/vite";
import { indexableSite } from "./src/config/seo.ts";
import { site } from "./src/config/site.ts";

const staging =
  process.env.STAGING_PREVIEW === "1" ||
  process.env.STAGING_INTEGRATION === "1";

export default defineConfig({
  site: indexableSite(site, staging),
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  integrations: [
    mdx(),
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
  vite: { plugins: [tailwind()] },
  devToolbar: { enabled: false },
});
