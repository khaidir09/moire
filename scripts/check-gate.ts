import { checkGate } from "./gate.ts";
try {
  process.stdout.write(
    "Menunggu jendela kuota baru, lalu pergantian berikutnya. Total 10–20 menit.\n",
  );
  const results = await checkGate(
    process.argv[2] ?? "",
    process.env.CF_ACCESS_SESSION ?? "",
  );
  for (const { id, status, requestId } of results)
    process.stdout.write(
      "PASS " + id + " · HTTP " + status + " · " + requestId + "\n",
    );
  process.stdout.write(
    "Bandingkan jumlah baris leads sebelum dan sesudah untuk memastikan nol insert.\n",
  );
} catch (error) {
  process.stderr.write(
    (error instanceof Error ? error.message : "Pemeriksaan gagal") + "\n",
  );
  process.exitCode = 1;
}
