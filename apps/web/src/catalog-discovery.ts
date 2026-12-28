import { type Collection, relatedWorkflows } from "@watlas/search";
import { readDiscovery } from "./catalog";
import { type Locale, SOURCE_LOCALE } from "./i18n/locale";

// Trusted normalized discovery data is produced by the build-only pipeline.
export { publishedLocales, readDiscovery } from "./catalog";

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

/** Workflows related to one, in the same order in every language: those a language does not have are left out. */
export function relatedIn(locale: Locale, id: string, limit = 3) {
  const source = readDiscovery(SOURCE_LOCALE).workflows;
  if (locale === SOURCE_LOCALE) return relatedWorkflows(source, id, limit);
  const { workflows } = readDiscovery(locale);
  return relatedWorkflows(source, id, source.length).flatMap(item => workflows.filter(workflow => workflow.id === item.id)).slice(0, limit);
}
