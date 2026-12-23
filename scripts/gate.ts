const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// Every request must be rejected before storage. Tokens are deliberately invalid.
export async function checkGate(
  origin: string,
  session: string,
  transport: typeof fetch = fetch,
  wait: (ms: number) => Promise<void> = pause,
  now: () => number = Date.now,
) {
  if (
    !URL.canParse(origin) ||
    new URL(origin).origin !== origin ||
    !origin.startsWith("https://") ||
    new URL(origin).port
  )
    throw new Error("Periksa origin HTTPS tanpa garis miring.");
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(session))
    throw new Error("CF_ACCESS_SESSION kosong atau bukan token sesi Access.");

  async function expectReject(
    id: string,
    body: string,
    status: number,
    code: string,
    source = origin,
  ) {
    const response = await transport(origin + "/api/leads", {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: {
        Origin: source,
        "Content-Type": "application/json",
        Cookie: "CF_Authorization=" + session,
      },
      body,
    });
    if (response.status >= 300 && response.status < 400)
      throw new Error(id + ": sesi Access ditolak atau berakhir.");
    const result = (await response.json().catch(() => null)) as {
      ok?: unknown;
      code?: unknown;
      requestId?: unknown;
    } | null;
    if (
      response.status !== status ||
      result?.ok !== false ||
      result.code !== code ||
      typeof result.requestId !== "string"
    )
      throw new Error(
        id +
          ": diharapkan " +
          status +
          " " +
          code +
          ", diterima HTTP " +
          response.status +
          (typeof result?.code === "string" ? " " + result.code : "") +
          ".",
      );
    return { id, status, requestId: result.requestId, response };
  }

  const lead = () => ({
    submissionId: crypto.randomUUID(),
    name: "Uji Gerbang Staging",
    email: "user@example.com",
    message: "Data sintetis untuk pengujian penolakan.",
    privacyAcknowledged: true,
    turnstileToken: "token-sintetis-tidak-valid",
  });
  const results = [
    await expectReject(
      "T04 kontak kosong",
      JSON.stringify({ ...lead(), email: null }),
      422,
      "VALIDATION",
    ),
    await expectReject("T04 body besar", "x".repeat(8193), 413, "TOO_LARGE"),
    await expectReject(
      "T05 origin asing",
      JSON.stringify(lead()),
      403,
      "ORIGIN",
      "https://example.org",
    ),
  ];

  // Start in a fresh quota window so earlier attempts cannot affect the count.
  await wait(600000 - (now() % 600000) + 2000);
  for (let attempt = 1; attempt <= 5; attempt++)
    results.push(
      await expectReject(
        "T05 token salah " + attempt + "/5",
        JSON.stringify(lead()),
        403,
        "BOT",
      ),
    );
  const blocked = await expectReject(
    "T14 percobaan keenam",
    JSON.stringify(lead()),
    429,
    "RATE_LIMIT",
  );
  const retryAfter = Number(blocked.response.headers.get("Retry-After"));
  if (!Number.isInteger(retryAfter) || retryAfter < 1 || retryAfter > 600)
    throw new Error("T14: Retry-After tidak valid.");
  results.push(blocked);

  await wait(retryAfter * 1000 + 2000);
  results.push(
    await expectReject(
      "T14 pulih setelah jendela",
      JSON.stringify(lead()),
      403,
      "BOT",
    ),
  );
  return results.map(({ id, status, requestId }) => ({
    id,
    status,
    requestId,
  }));
}
