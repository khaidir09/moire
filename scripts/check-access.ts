import { readdirSync } from "node:fs";
import { checkAccess } from "./access.ts";
try {
  const css = readdirSync(
    ".cloudflare/output/v1/workers/default/assets/_astro",
  ).find((name) => name.endsWith(".css"));
  if (!css) throw new Error("Jalankan pnpm staging:build terlebih dahulu.");
  await checkAccess(
    process.argv[2] ?? "",
    process.argv[3] ?? "",
    "/_astro/" + css,
  );
  process.stdout.write(
    "Enam permintaan anonim dialihkan ke login Access. Uji identitas dan URL alternatif masih diperlukan.\n",
  );
} catch (error) {
  process.stderr.write(
    (error instanceof Error ? error.message : "Pemeriksaan gagal") + "\n",
  );
  process.exitCode = 1;
}
