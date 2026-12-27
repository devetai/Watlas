import { createHash } from "node:crypto";
import { CATALOG_FORMAT, packCatalog, type CatalogData } from "@watlas/search";
import { buildSearchAssets, type SearchAssets } from "@watlas/search/build";
import { readDiscovery } from "../catalog-discovery";
import { projectExploreWorkflow } from "./explore";

type StaticData = { revision: string; catalog: string; search: SearchAssets };

/** Every static data file of one build carries the same revision, so a browser
 * can detect that it combined files from two deployments. It is derived from the
 * generated files, not from the content: the same content partitioned another
 * way is equally unsafe to mix. */
export function buildStaticData(limits?: Parameters<typeof buildSearchAssets>[2]): StaticData {
  const { workflows, collections, guides, documents } = readDiscovery();
  const entry = ({ id, title, summary }: { id: string; title: string; summary: string }) => ({ id, title, summary });
  const stamp = (revision: string) => {
    const catalog: CatalogData = {
      format: CATALOG_FORMAT, revision,
      workflows: workflows.map(projectExploreWorkflow), collections: collections.map(entry), guides: guides.map(entry),
    };
    return { revision, catalog: JSON.stringify(packCatalog(catalog)), search: buildSearchAssets(documents, revision, limits) };
  };
  return stamp(createHash("sha256").update(JSON.stringify(stamp("unstamped"))).digest("hex").slice(0, 16));
}

// Build-only: several endpoints share one result.
let assets: StaticData | undefined;
export function staticData() {
  assets ??= buildStaticData();
  return assets;
}

export const jsonResponse = (body: string) => new Response(body, {
  headers: { "Content-Type": "application/json; charset=utf-8" },
});
