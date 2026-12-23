import js from "@eslint/js";
import ts from "typescript-eslint";
import astro from "eslint-plugin-astro";
import { defineConfig, globalIgnores } from "eslint/config";
export default defineConfig([
  globalIgnores([
    ".astro/**",
    ".cloudflare/**",
    ".wrangler/**",
    "dist/**",
    "test-results/**",
    "playwright-report/**",
  ]),
  {
    files: ["**/*.mjs"],
    extends: [js.configs.recommended],
    languageOptions: { globals: { process: "readonly", Response: "readonly" } },
  },
  { files: ["**/*.ts"], extends: [ts.configs.recommended] },
  ...astro.configs.recommended,
  {
    files: ["**/*.astro"],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
]);
