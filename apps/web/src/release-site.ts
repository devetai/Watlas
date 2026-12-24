// Build-only release policy. Production indexing requires explicit owner-provided configuration.
type Settings = { publicIndexing: boolean; origin: string | null };
export const privateDashboard = "/vi/my-workflows/";
export function readReleaseSettings(env: { WATLAS_PUBLIC_INDEXING?: string; WATLAS_SITE_URL?: string }): Settings {
  const flag = env.WATLAS_PUBLIC_INDEXING;
  if (flag !== undefined && flag !== "" && flag !== "0" && flag !== "1") {
    throw new Error("WATLAS_PUBLIC_INDEXING must be 0 or 1");
  }
  if (flag !== "1") return { publicIndexing: false, origin: null };
  const raw = env.WATLAS_SITE_URL;
  if (!raw || raw.trim() !== raw) throw new Error("Public indexing requires a valid HTTPS WATLAS_SITE_URL origin");
  let site: URL;
  try { site = new URL(raw); }
  catch { throw new Error("Public indexing requires a valid HTTPS WATLAS_SITE_URL origin"); }
  const labels = site.hostname.split(".");
  const validDns = site.hostname.length <= 253 && labels.length >= 2 &&
    labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
    /[a-z]/.test(labels[labels.length - 1] ?? "");
  if (site.protocol !== "https:" || !validDns || site.port || site.username || site.password || site.search || site.hash ||
      (raw !== site.origin && raw !== `${site.origin}/`)) {
    throw new Error("WATLAS_SITE_URL must be a canonical HTTPS DNS origin (no port, path, credentials, query or fragment)");
  }
  return { publicIndexing: true, origin: site.origin };
}

function canonicalPath(pathname: string) {
  // Same-origin, normalized root-relative static pages only; never accept arbitrary absolute URLs.
  if (pathname === "/404.html") return "/404/";
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?)?$/.test(pathname)) throw new Error("Invalid static page pathname");
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

export function pageMetadata(settings: Settings, pathname: string) {
  const path = canonicalPath(pathname);
  if (!settings.publicIndexing) return { robots: "noindex,nofollow", canonical: null };
  if (path === privateDashboard || path === "/404/") return { robots: "noindex,follow", canonical: null };
  return { robots: "index,follow", canonical: `${settings.origin}${path}` };
}

export function createSitemap(settings: Settings, pages: string[]) {
  const canonicalUrls = pages.flatMap(pathname => {
    const meta = pageMetadata(settings, pathname);
    return meta.canonical ? [meta.canonical] : [];
  });
  const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
  const publicPages = [...new Set(canonicalUrls)].sort().map(url => `  <url><loc>${escapeXml(url)}</loc></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...publicPages, '</urlset>', ''].join("\n");
}

export function createRobots(settings: Settings) {
  // Do not block the private dashboard in an indexed site: crawler must see its noindex.
  return settings.publicIndexing
    ? `User-agent: *\nAllow: /\nSitemap: ${settings.origin}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
}
