export async function checkAccess(
  origin: string,
  team: string,
  asset: string,
  transport = fetch,
) {
  if (
    !URL.canParse(origin) ||
    new URL(origin).origin !== origin ||
    !origin.startsWith("https://") ||
    new URL(origin).port ||
    !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team)
  ) {
    throw new Error(
      "Periksa origin HTTPS tanpa garis miring dan domain tim Access.",
    );
  }
  for (const path of [
    "/",
    "/kontak/",
    asset,
    "/__probe",
    "/sistem-visual",
    "/api/leads",
  ]) {
    const post = path === "/api/leads";
    const response = await transport(origin + path, {
      redirect: "manual",
      credentials: "omit",
      signal: AbortSignal.timeout(10000),
      ...(post
        ? {
            method: "POST",
            headers: { Origin: origin, "Content-Type": "application/json" },
            body: "{}",
          }
        : {}),
    });
    await response.body?.cancel();
    const location = response.headers.get("location") ?? "";
    const login = URL.canParse(location) ? new URL(location) : null;
    if (
      ![302, 303, 307].includes(response.status) ||
      login?.origin !== "https://" + team ||
      !login.pathname.startsWith("/cdn-cgi/access/login/")
    ) {
      throw new Error(
        "Pengalihan Access tidak terkonfirmasi untuk " +
          path +
          " (HTTP " +
          response.status +
          ").",
      );
    }
  }
}
