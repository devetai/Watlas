import { publishedLocales } from "../catalog";
import { createSitemap, readReleaseSettings } from "../release-site";
import { localePages } from "../site-pages";

export const prerender = true;
export function GET() {
  const pages = publishedLocales().flatMap(locale => [...localePages(locale)]);
  return new Response(createSitemap(readReleaseSettings(process.env), pages), {
    headers: { "Content-Type": "application/xml; charset=utf-8" }
  });
}
