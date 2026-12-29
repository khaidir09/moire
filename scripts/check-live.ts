import { checkLive } from "./live.ts";
try {
  const problems = await checkLive(process.argv[2] ?? "");
  if (problems.length) throw new Error(problems.join("\n"));
  process.stdout.write(
    "Pemeriksaan situs lulus. Penyimpanan prospek dan email belum diuji.\n",
  );
} catch (error) {
  process.stderr.write(
    (error instanceof Error ? error.message : "Pemeriksaan gagal") + "\n",
  );
  process.exitCode = 1;
}
