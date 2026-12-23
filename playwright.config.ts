import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: process.env.MOIRE_TEST_SOCKET
    ? "tests/contact"
    : "tests/integration",
  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: process.env.MOIRE_TEST_SOCKET
          ? "playwright-report/contact"
          : "playwright-report",
        open: "never",
      },
    ],
  ],
  use: { baseURL: "http://127.0.0.1:15431", screenshot: "only-on-failure" },
  webServer: [
    {
      command: "pnpm preview --ignore-lock --host 127.0.0.1 --port 15431",
      url: "http://127.0.0.1:15431",
    },
    ...["1", "missing"].map((mode, index) => ({
      command: `pnpm dev --ignore-lock --host 127.0.0.1 --port ${15432 + index}`,
      env: {
        WORKER_SMOKE: mode,
        PUBLIC_TURNSTILE_SITE_KEY: "synthetic-local-widget",
      },
      url: `http://127.0.0.1:${15432 + index}`,
    })),
  ],
});
