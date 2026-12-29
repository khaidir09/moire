// Paste into the console on the staging contact page, close DevTools, then press Mulai.
// Creates exactly one synthetic lead and one test notification.
(() => {
  document.querySelector("#uji-t06")?.remove();
  const sitekey = document.querySelector("#konsultasi")?.dataset.sitekey;
  const panel = document.createElement("section");
  panel.id = "uji-t06";
  panel.style.cssText =
    "position:fixed;inset:12px 12px auto auto;width:min(420px,calc(100vw - 24px));max-height:90vh;overflow:auto;z-index:99999;padding:16px;background:#fff;color:#111;border:3px solid #2454d1;font:14px/1.5 monospace";
  const start = document.createElement("button");
  start.textContent = "Mulai uji T06";
  start.style.cssText = "padding:8px 16px;background:#c7f36b;font-weight:700";
  const now = document.createElement("p");
  now.textContent = sitekey
    ? "Tutup DevTools, lalu klik Mulai. Biarkan tab ini terbuka."
    : "Buka halaman /kontak di staging terlebih dahulu.";
  start.disabled = !sitekey;
  const box = document.createElement("div");
  const log = document.createElement("pre");
  log.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere";
  panel.append(start, now, box, log);
  document.body.append(panel);

  const say = (text) => (now.textContent = text);
  const note = (text) => (log.textContent += text + "\n");
  const windowId = () => Math.floor(Date.now() / 600000);
  async function until(time, label) {
    while (Date.now() < time) {
      say(label + " " + Math.ceil((time - Date.now()) / 1000) + " detik.");
      await new Promise((done) => setTimeout(done, 1000));
    }
  }
  const nextWindow = () => (windowId() + 1) * 600000 + 2000;

  async function loadWidget() {
    if (window.turnstile) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = resolve;
      script.onerror = () => reject(Error("Turnstile tidak dapat dimuat"));
      document.head.append(script);
    });
  }
  async function getToken(label, action = "lead_submit") {
    say("Verifikasi " + label + ". Centang kotak jika muncul.");
    const slot = document.createElement("div");
    box.replaceChildren(slot);
    let id;
    let timer;
    try {
      const value = await new Promise((resolve, reject) => {
        const fail = (reason) => {
          reject(Error("Turnstile gagal: " + reason));
          return true;
        };
        timer = setTimeout(() => fail("waktu habis"), 120000);
        id = window.turnstile.render(slot, {
          sitekey,
          action,
          language: "id",
          retry: "never",
          "refresh-expired": "never",
          "response-field": false,
          callback: resolve,
          "error-callback": fail,
          "timeout-callback": () => fail("waktu habis"),
        });
      });
      return { value, at: Date.now() };
    } finally {
      clearTimeout(timer);
      if (id !== undefined) window.turnstile.remove(id);
      box.replaceChildren();
    }
  }

  const lead = {
    submissionId: crypto.randomUUID(),
    name: "Uji Duplikat Staging",
    email: "user@example.com",
    message: "Data sintetis untuk pengujian T06.",
    privacyAcknowledged: true,
    sourcePath: "/kontak",
  };
  async function send(token, changes = {}) {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...lead,
        ...changes,
        turnstileToken: token.value,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    const result = await response.json();
    return {
      status: response.status,
      code: result.code ?? "OK",
      requestId: result.requestId,
    };
  }
  function check(label, results, expected) {
    const actual = results
      .map(({ status, code }) => status + " " + code)
      .sort()
      .join(", ");
    const pass = actual === expected;
    note((pass ? "PASS " : "FAIL ") + label + " · " + actual);
    for (const { requestId } of results) note("  " + requestId);
    if (!pass) throw Error("Hasil berbeda, seharusnya " + expected);
  }

  start.onclick = async () => {
    start.remove();
    try {
      await loadWidget();
      const old = await getToken("1/6");
      // Four fresh tokens and five requests must fit in one quota window.
      if (Date.now() % 600000 > 240000)
        await until(nextWindow(), "Menunggu jendela kuota baru:");
      const quota = windowId();
      const tokens = [];
      for (let i = 2; i <= 5; i++) tokens.push(await getToken(i + "/6"));
      if (windowId() !== quota || Date.now() - tokens[0].at > 240000)
        throw Error("Verifikasi terlalu lama. Muat ulang dan ulangi");
      say("Mengirim permintaan.");
      note("submissionId " + lead.submissionId);
      check(
        "T06 tiga permintaan paralel",
        await Promise.all(tokens.slice(0, 3).map((token) => send(token))),
        "200 OK, 200 OK, 201 OK",
      );
      check(
        "T06 isi berbeda",
        [await send(tokens[3], { message: "Isi berbeda dengan UUID sama." })],
        "409 CONFLICT",
      );
      check("T05 token dipakai ulang", [await send(tokens[0])], "403 BOT");
      await until(
        Math.max(nextWindow(), old.at + 330000),
        "Menunggu token kedaluwarsa dan kuota baru:",
      );
      check("T05 token kedaluwarsa", [await send(old)], "403 BOT");
      const other = await getToken("6/6", "uji_action_salah");
      check("T05 action salah", [await send(other)], "403 BOT");
      say("SELESAI. Salin seluruh hasil di bawah.");
    } catch (error) {
      say("BERHENTI. Salin hasil di bawah.");
      note("GALAT " + (error instanceof Error ? error.message : "tidak jelas"));
    }
  };
})();
