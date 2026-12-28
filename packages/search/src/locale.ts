import { TAXONOMY, toDocuments, type Collection, type DiscoveryData, type DiscoveryWorkflow, type Guide, type Taxonomy } from "./metadata";
import english from "./taxonomy.en.json" with { type: "json" };

/** A label for every ID of the taxonomy. IDs, order and domains stay those of the one taxonomy, so that a filter or a
 * link means the same in every language. */
function translate(names: Readonly<Record<string, Readonly<Record<string, string>>>>): Taxonomy {
  return Object.fromEntries(Object.entries(TAXONOMY).map(([list, items]) => [list, items.map(item => {
    const label = names[list]?.[item.id];
    if (!label) throw new Error(`No label for ${list}.${item.id}`);
    return { ...item, label };
  })])) as Taxonomy;
}

const taxonomies: Readonly<Record<string, Taxonomy>> = { vi: TAXONOMY, en: translate(english) };
export function taxonomyFor(locale: string): Taxonomy {
  const taxonomy = taxonomies[locale];
  if (!taxonomy) throw new Error(`No taxonomy for ${locale}`);
  return taxonomy;
}

/** The library as one language shows it, with the documents its search finds. */
export function localizeDiscovery(locale: string, workflows: DiscoveryWorkflow[], collections: Collection[], guides: Guide[]): DiscoveryData {
  return { workflows, collections, guides, documents: toDocuments(workflows, collections, guides, locale, taxonomyFor(locale)) };
}
