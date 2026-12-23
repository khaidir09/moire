import { findReleaseProblems } from "./release.ts";

const problems = findReleaseProblems(
  ".cloudflare/output/v1/workers/default",
  process.env.PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);
if (process.env.STAGING_PREVIEW || process.env.STAGING_INTEGRATION)
  problems.push("Hapus variabel STAGING_ sebelum build rilis.");
if (process.env.WORKER_SMOKE) problems.push("Hapus WORKER_SMOKE.");
if (problems.length) {
  process.stderr.write(
    "Build belum layak rilis:\n" +
      problems.map((problem) => "- " + problem + "\n").join(""),
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    "Build lulus pemeriksaan rilis. Persetujuan pendiri dan gerbang staging diperiksa terpisah.\n",
  );
}
