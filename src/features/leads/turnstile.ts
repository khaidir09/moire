import { documentLang, translator } from "../../i18n";

const lang = documentLang();
const t = translator(lang);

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
            t(
              "Verifikasi tidak selesai karena waktu habis. Klik Coba lagi dan centang kotak jika muncul.",
              "Verification timed out. Click Try again and tick the box if it appears.",
            ),
          ),
        );
      timeout = window.setTimeout(expired, 180000);
      id = widget.render(container, {
        sitekey,
        action: "lead_submit",
        size: container.clientWidth >= 300 ? "normal" : "compact",
        theme: "light",
        language: lang,
        retry: "never",
        "before-interactive-callback": () => {
          guide(
            t(
              "Centang kotak verifikasi Cloudflare di atas. Setelah berhasil, formulir akan dikirim otomatis.",
              "Tick the Cloudflare verification box above. Once it succeeds, the form is sent automatically.",
            ),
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
                t(
                  `Verifikasi Cloudflare gagal (kode ${code}). Isian belum dikirim. Matikan emulasi perangkat di DevTools atau coba di ponsel asli. Jika masih gagal, buka Pemecahan masalah pada widget di atas.`,
                  `Cloudflare verification failed (code ${code}). Your entry was not sent. Turn off device emulation in DevTools or try a real phone. If it still fails, open Troubleshoot in the widget above.`,
                ),
              ),
            );
            return true;
          }
          const detail = /^\d{6}$/.test(code)
            ? ` (${t("kode", "code")} ${code})`
            : "";
          reject(
            new VerificationError(
              t(
                `Verifikasi Cloudflare gagal${detail}. Isian belum dikirim. Tutup alat pengembang dan klik Coba lagi. Jika tetap gagal, gunakan browser atau jaringan lain.`,
                `Cloudflare verification failed${detail}. Your entry was not sent. Close developer tools and click Try again. If it still fails, use another browser or network.`,
              ),
            ),
          );
          return true;
        },
        "unsupported-callback": () =>
          reject(
            new VerificationError(
              t(
                "Browser tidak mendukung verifikasi. Gunakan browser terbaru.",
                "Your browser does not support verification. Use an up-to-date browser.",
              ),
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
