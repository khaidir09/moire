export type Lang = "id" | "en";

/** Kedua bahasa ditulis berdampingan: t("Kontak", "Contact"). */
export const translator = (lang: Lang) => (id: string, en: string) =>
  lang === "en" ? en : id;

/** Halaman Indonesia berada di akar, halaman Inggris di bawah /en. */
export function localize(url: URL) {
  const lang: Lang = /^\/en(\/|$)/.test(url.pathname) ? "en" : "id";
  const pathFor = (target: Lang, path: string) =>
    target === "en" ? "/en" + (path === "/" ? "" : path) : path;
  return {
    lang,
    t: translator(lang),
    pathFor,
    /** Tautan internal dalam bahasa halaman ini. */
    href: (path: string) => pathFor(lang, path),
    /** Alamat halaman tanpa awalan bahasa dan garis miring akhir. */
    current:
      url.pathname.replace(/^\/en(?=\/|$)/, "").replace(/\/$/, "") || "/",
  };
}

/** Bahasa halaman untuk skrip yang berjalan di peramban. */
export const documentLang = (): Lang =>
  document.documentElement.lang === "en" ? "en" : "id";
