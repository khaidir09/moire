export function indexableSite(
  {
    brand,
    publicUrl,
    whatsapp,
  }: {
    brand: string | null;
    publicUrl: string | null;
    whatsapp: string | null;
  },
  staging: boolean,
) {
  if (staging || publicUrl === null) return undefined;
  if (
    !URL.canParse(publicUrl) ||
    !publicUrl.startsWith("https://") ||
    new URL(publicUrl).origin !== publicUrl
  )
    throw new Error("publicUrl harus berupa origin HTTPS tanpa garis miring.");
  if (!brand?.trim())
    throw new Error("Isi brand yang disetujui sebelum mengatur publicUrl.");
  if (!whatsapp)
    throw new Error("Isi whatsapp resmi sebelum mengatur publicUrl.");
  return publicUrl;
}

// Static assets are served with a trailing slash, so canonical URLs use it too.
export function canonical(path: string, site: URL) {
  return new URL(path.replace(/\/*$/, "/"), site).href;
}

export function robots(site: URL | undefined) {
  return site
    ? "User-agent: *\nDisallow: /api/\n\nSitemap: " +
        new URL("/sitemap.xml", site).href +
        "\n"
    : "User-agent: *\nDisallow: /\n";
}

export function sitemap(site: URL | undefined, paths: string[]) {
  const urls = site
    ? paths.map((path) => "<url><loc>" + canonical(path, site) + "</loc></url>")
    : [];
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.join("") +
    "</urlset>\n"
  );
}
