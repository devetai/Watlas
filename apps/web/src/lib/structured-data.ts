import type { Collection, DiscoveryWorkflow } from "@watlas/search";
import { type Locale, localePath } from "../i18n/locale";

// JSON-LD for indexed pages. It only repeats what the page shows. No ratings, authors, dates or
// organization: the site has none to state. No HowTo: a workflow branches, and Google's list of supported types no longer has it.
const context = "https://schema.org";
type Crumb = { name: string; path: string };

/** `<` is escaped, so that no text can close the script element. */
export const serializeStructuredData = (item: object) => JSON.stringify(item).replaceAll("<", "\\u003c");

export function breadcrumbs(canonical: string, trail: readonly Crumb[]) {
  return {
    "@context": context, "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, path }, index) =>
      ({ "@type": "ListItem", position: index + 1, name, item: new URL(path, canonical).href }))
  };
}

export function website(canonical: string, description: string, locale: Locale = "vi") {
  return { "@context": context, "@type": "WebSite", name: "Watlas", url: canonical, inLanguage: locale, description };
}

export function workflowResource(canonical: string, workflow: DiscoveryWorkflow, level: string | undefined, locale: Locale = "vi") {
  return {
    "@context": context, "@type": "LearningResource",
    name: workflow.title, description: workflow.summary, url: canonical, inLanguage: locale,
    timeRequired: `PT${workflow.estimatedMinutes}M`, ...(level && { educationalLevel: level }),
    isAccessibleForFree: true
  };
}

export function collectionPage(canonical: string, collection: Collection, workflows: readonly DiscoveryWorkflow[], ordered: boolean, locale: Locale = "vi") {
  return {
    "@context": context, "@type": "CollectionPage",
    name: collection.title, description: collection.summary, url: canonical, inLanguage: locale,
    mainEntity: {
      "@type": "ItemList", numberOfItems: workflows.length,
      itemListOrder: `${context}/${ordered ? "ItemListOrderAscending" : "ItemListUnordered"}`,
      itemListElement: workflows.map(({ id, title }, index) =>
        ({ "@type": "ListItem", position: index + 1, name: title, url: new URL(localePath(locale, `workflows/${id}/`), canonical).href }))
    }
  };
}
