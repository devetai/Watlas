import { LOCALES, type Locale, SOURCE_LOCALE, parsePath, translatedPath } from "./i18n/locale.ts";
import policy from "./release-policy.json" with { type: "json" };

// Build-only release policy. release-policy.json is the one switch between noindex and index, so
// that the host, CI and a later rebuild of the same commit agree. Only the owner decides to turn
// it on: docs/development/SEARCH_LAUNCH.md. WATLAS_PUBLIC_INDEXING overrides it for local rehearsals;
// at the host it can only close the site, so that a setting there never publishes without a commit.
type Settings = { publicIndexing: boolean; origin: string | null };
/** Shows only what the reader's browser holds, in any language. */
const isPrivateDashboard = (path: string) => LOCALES.some(locale => path === `/${locale}/my-workflows/`);
type Environment = { WATLAS_PUBLIC_INDEXING?: string; WATLAS_SITE_URL?: string; VERCEL?: string; VERCEL_ENV?: string };
export function readReleaseSettings(env: Environment, committed: { publicIndexing: boolean; origin: string } = policy): Settings {
  const flag = env.WATLAS_PUBLIC_INDEXING;
  if (flag !== undefined && flag !== "" && flag !== "0" && flag !== "1") {
    throw new Error("WATLAS_PUBLIC_INDEXING must be 0 or 1");
  }
  const host = Boolean(env.VERCEL || env.VERCEL_ENV);
  if (host && flag === "1") throw new Error("WATLAS_PUBLIC_INDEXING=1 is for local rehearsals; only release-policy.json opens the site");
  // A preview deployment of a pull request is never the public site.
  const preview = host && env.VERCEL_ENV !== "production";
  if (flag !== "1" && (flag === "0" || preview || committed.publicIndexing !== true)) return { publicIndexing: false, origin: null };
  const raw = flag === "1" ? env.WATLAS_SITE_URL : committed.origin;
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
  if (isPrivateDashboard(path) || path === "/404/") return { robots: "noindex,follow", canonical: null };
  return { robots: "index,follow", canonical: `${settings.origin}${path}` };
}

/** Value of X-Robots-Tag for one built file, or null for none. It repeats the policy of the page and
 * keeps data files, which are not pages, out of an indexed site. */
export function robotsHeader(settings: Settings, file: string | undefined): string | null {
  if (!settings.publicIndexing) return "noindex, nofollow";
  if (!file || file === "404.html" || file === "third-party-notices.txt" || file.endsWith(".json")) return "noindex";
  if (!file.endsWith(".html")) return null;
  return pageMetadata(settings, `/${file.replace(/index\.html$/, "")}`).canonical ? null : "noindex";
}

/** Preview image for shared links. Networks need an absolute address, also while pages stay noindex. */
export function socialImage(settings: Settings, name: string) {
  return `${settings.origin ?? policy.origin}/social/${name}.png`;
}

export type Alternate = { lang: Locale | "x-default"; path: string };
/** The versions of one page, itself included, for hreflang. `others` holds the same page in other languages and must
 * exist; without any there is nothing to announce. Readers of any other language get the source. */
export function alternatesOf(path: string, others: readonly string[]): Alternate[] {
  if (!others.length) return [];
  const order = ({ lang }: Alternate) => (LOCALES as readonly string[]).indexOf(lang);
  const versions: Alternate[] = [path, ...others].map(version => ({ lang: parsePath(version).locale, path: version }))
    .sort((a, b) => order(a) - order(b));
  const source = versions.find(({ lang }) => lang === SOURCE_LOCALE);
  return source ? [...versions, { lang: "x-default", path: source.path }] : versions;
}

export function createSitemap(settings: Settings, pages: string[]) {
  const paths = [...new Set(pages.map(canonicalPath))].filter(path => pageMetadata(settings, path).canonical);
  const indexed = new Set(paths);
  const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
  const address = (path: string) => escapeXml(`${settings.origin}${path}`);
  let translated = false;
  const publicPages = paths.sort().map(path => {
    const others = LOCALES.filter(locale => locale !== parsePath(path).locale).flatMap(locale => translatedPath(path, locale) ?? []).filter(other => indexed.has(other));
    const links = alternatesOf(path, others).map(({ lang, path: href }) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${address(href)}"/>`).join("");
    translated ||= links !== "";
    return `  <url><loc>${address(path)}</loc>${links}</url>`;
  });
  return ['<?xml version="1.0" encoding="UTF-8"?>', `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${translated ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>`, ...publicPages, '</urlset>', ''].join("\n");
}

export function createRobots(settings: Settings) {
  // Do not block the private dashboard in an indexed site: crawler must see its noindex.
  return settings.publicIndexing
    ? `User-agent: *\nAllow: /\nSitemap: ${settings.origin}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
}
