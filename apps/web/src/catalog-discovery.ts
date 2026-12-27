import type { Collection } from "@watlas/search";

// Trusted normalized discovery data is produced by the build-only pipeline.
export { readDiscovery } from "./catalog";

/** Learning paths are collections whose order matters; the ID prefix marks them. */
export const isLearningPath = (collection: Collection) => collection.id.startsWith("path-");

/** Up to three other collections: first those that share most workflows. None is better than an unrelated one. */
export function relatedCollections(collections: readonly Collection[], id: string): Collection[] {
  const current = new Set(collections.find(collection => collection.id === id)?.workflowIds);
  return collections.filter(collection => collection.id !== id)
    .map((collection, order) => ({ collection, order, shared: collection.workflowIds.filter(workflow => current.has(workflow)).length }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || a.order - b.order).slice(0, 3).map(({ collection }) => collection);
}
