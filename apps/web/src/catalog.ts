import type { DiscoveryData } from "@watlas/search";
import type { loadSnapshot } from "@watlas/content-pipeline";
import catalog from "../../../generated/catalog.json";

// The trusted CLI validates and generates this artifact before Astro starts.
export type CatalogEntry = ReturnType<typeof loadSnapshot>[number];

export function readEntries(): CatalogEntry[] {
  // JSON inference adds absent keys from sibling workflows as undefined.
  // Rebuild the content lookup with only the entry's own normalized blocks.
  return catalog.workflows.map(({ definition, content }) => ({
    definition: definition as CatalogEntry["definition"],
    content: Object.fromEntries(Object.entries(content).filter(([, blocks]) => blocks !== undefined)),
  }));
}

export function readCatalog() {
  return readEntries().map(entry => entry.definition);
}

export function readDiscovery(): DiscoveryData {
  return catalog.discovery as DiscoveryData;
}
