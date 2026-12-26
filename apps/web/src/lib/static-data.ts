import { createHash } from "node:crypto";
import { CATALOG_FORMAT, type CatalogData } from "@watlas/search";
import { buildSearchAssets, type SearchAssets } from "@watlas/search/build";
import { readDiscovery } from "../catalog-discovery";
import { projectExploreWorkflow } from "./explore";

// Build-only. Every static data file of one build carries the same revision, so
// a browser can detect that it combined files from two deployments.
let assets: { catalog: string; search: SearchAssets } | undefined;

export function staticData() {
  if (!assets) {
    const { workflows, collections, guides, documents } = readDiscovery();
    const entry = ({ id, title, summary }: { id: string; title: string; summary: string }) => ({ id, title, summary });
    const revision = createHash("sha256").update(JSON.stringify(documents)).update(JSON.stringify(workflows)).digest("hex").slice(0, 16);
    const catalog: CatalogData = {
      format: CATALOG_FORMAT, revision,
      workflows: workflows.map(projectExploreWorkflow), collections: collections.map(entry), guides: guides.map(entry),
    };
    assets = { catalog: JSON.stringify(catalog), search: buildSearchAssets(documents, revision) };
  }
  return assets;
}

export const jsonResponse = (body: string) => new Response(body, {
  headers: { "Content-Type": "application/json; charset=utf-8" },
});
