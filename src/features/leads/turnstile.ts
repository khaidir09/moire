type Widget = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: Widget;
  }
}

async function loadWidget(): Promise<Widget> {
  if (window.turnstile) return window.turnstile;
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = window.setTimeout(fail, 12000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error("widget unavailable"));
    }
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (window.turnstile) resolve(window.turnstile);
      else fail();
    };
    document.head.append(script);
  });
}

export class VerificationError extends Error {}

// Keep Cloudflare's troubleshooting link available until the next attempt.
const failedWidgets = new WeakMap<HTMLElement, string>();

export async function challenge(
  container: HTMLElement,
  sitekey: string,
  guide: (message: string) => void,
) {
  const widget = await loadWidget();
  const previous = failedWidgets.get(container);
  if (previous !== undefined) {
    widget.remove(previous);
    failedWidgets.delete(container);
    container.replaceChildren();
  }
  let keepFeedback = false;
  let id: string | undefined;
  let timeout: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => {
        reject(new Error("verification failed"));
        return true;
      };
      const expired = () =>
        reject(
          new VerificationError(
            "Verifikasi tidak selesai karena waktu habis. Klik Coba lagi dan centang kotak jika muncul.",
          ),
        );
      timeout = window.setTimeout(expired, 180000);
      id = widget.render(container, {
        sitekey,
        action: "lead_submit",
        size: container.clientWidth >= 300 ? "normal" : "compact",
        theme: "light",
        language: "id",
        retry: "never",
        "before-interactive-callback": () => {
          guide(
            "Centang kotak verifikasi Cloudflare di atas. Setelah berhasil, formulir akan dikirim otomatis.",
          );
          container.scrollIntoView({ block: "nearest" });
        },
        "response-field": false,
        callback: (token: string) => (token ? resolve(token) : fail()),
        "expired-callback": expired,
        "timeout-callback": expired,
        "error-callback": (code: string) => {
          if (/^(300|600)\d{3}$/.test(code)) {
            keepFeedback = true;
            reject(
              new VerificationError(
                "Verifikasi Cloudflare gagal (kode " +
                  code +
                  "). Isian belum dikirim. Matikan emulasi perangkat di DevTools atau coba di ponsel asli. Jika masih gagal, buka Pemecahan masalah pada widget di atas.",
              ),
            );
            return true;
          }
          const detail = /^\d{6}$/.test(code) ? " (kode " + code + ")" : "";
          reject(
            new VerificationError(
              "Verifikasi Cloudflare gagal" +
                detail +
                ". Isian belum dikirim. Tutup alat pengembang dan klik Coba lagi. Jika tetap gagal, gunakan browser atau jaringan lain.",
            ),
          );
          return true;
        },
        "unsupported-callback": () =>
          reject(
            new VerificationError(
              "Browser tidak mendukung verifikasi. Gunakan browser terbaru.",
            ),
          ),
      });
      container.focus();
    });
  } finally {
    clearTimeout(timeout);
    if (keepFeedback && id !== undefined) {
      failedWidgets.set(container, id);
    } else {
      if (id !== undefined) widget.remove(id);
      container.replaceChildren();
    }
  }
}
