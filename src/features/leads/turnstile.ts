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

export async function challenge(container: HTMLElement, sitekey: string) {
  const widget = await loadWidget();
  let id: string | undefined;
  let timeout: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => {
        reject(new Error("verification failed"));
        return true;
      };
      timeout = window.setTimeout(fail, 120000);
      id = widget.render(container, {
        sitekey,
        action: "lead_submit",
        size: "compact",
        language: document.documentElement.lang.slice(0, 2),
        retry: "never",
        "response-field": false,
        callback: (token: string) => (token ? resolve(token) : fail()),
        "expired-callback": fail,
        "timeout-callback": fail,
        "error-callback": fail,
        "unsupported-callback": fail,
      });
      container.focus();
    });
  } finally {
    clearTimeout(timeout);
    if (id !== undefined) widget.remove(id);
    container.replaceChildren();
  }
}
