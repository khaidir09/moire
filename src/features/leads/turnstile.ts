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

export async function challenge(
  container: HTMLElement,
  sitekey: string,
  guide: (message: string) => void,
) {
  const widget = await loadWidget();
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
        size: container.clientWidth >= 300 ? "flexible" : "compact",
        theme: "light",
        language: "id",
        retry: "auto",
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
          if (/^(300|600)/.test(code)) {
            guide(
              "Cloudflare sedang mencoba lagi. Centang kotak verifikasi jika muncul.",
            );
            return true;
          }
          const detail = /^\d{6}$/.test(code) ? " (kode " + code + ")" : "";
          reject(
            new VerificationError(
              "Verifikasi Cloudflare gagal" +
                detail +
                ". Klik Coba lagi atau gunakan browser lain.",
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
    if (id !== undefined) widget.remove(id);
    container.replaceChildren();
  }
}
