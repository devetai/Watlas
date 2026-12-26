import { TAXONOMY } from "@watlas/search";
import { readDiscovery } from "../catalog-discovery";
import { explorePaths } from "../lib/explore";
import { createSitemap, readReleaseSettings } from "../release-site";

export const prerender = true;
export function GET() {
  const { workflows, documents } = readDiscovery();
  const paths = [
    "/", "/vi/collections/", "/vi/guides/", "/vi/about/",
    ...explorePaths(workflows, TAXONOMY.domains),
    ...documents.map(document => document.href)
  ];
  return new Response(createSitemap(readReleaseSettings(process.env), paths), {
    headers: { "Content-Type": "application/xml; charset=utf-8" }
  });
}
