import { TAXONOMY } from "@watlas/search";
import { readDiscovery } from "../catalog-discovery";
import { createSitemap, readReleaseSettings } from "../release-site";

export const prerender = true;
export function GET() {
  const paths = [
    "/", "/vi/explore/", "/vi/collections/", "/vi/guides/", "/vi/about/",
    ...TAXONOMY.domains.map(domain => `/vi/explore/${domain.id}/`),
    ...readDiscovery().documents.map(document => document.href)
  ];
  return new Response(createSitemap(readReleaseSettings(process.env), paths), {
    headers: { "Content-Type": "application/xml; charset=utf-8" }
  });
}
