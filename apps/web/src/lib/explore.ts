import { type DiscoveryWorkflow, type ExploreWorkflow, type Filters, serializeFilters, TAXONOMY } from "@watlas/search";
import type { Locale } from "../i18n/locale";

export const EXPLORE_PAGE_SIZE = 30;

// Deliberately enumerate display and facet fields at the server boundary.
// Search aliases, ranking-only metadata and detailed prerequisites/outputs
// remain in their respective index or workflow pages, not the shared catalog.
export function projectExploreWorkflow(w: DiscoveryWorkflow): ExploreWorkflow {
  const { id, title, summary, domain, estimatedMinutes, topic, secondaryTopics, difficulty, intents, tools } = w;
  return { id, title, summary, domain, estimatedMinutes, topic, secondaryTopics, difficulty, intents, tools };
}

export function parseExplorePage(value: string | null): number {
  if (!value || !/^[1-9][0-9]*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

// Static routes: one page per EXPLORE_PAGE_SIZE entries, at least one per domain.
export function explorePages(workflows: readonly { domain: string }[], domains: readonly { id: string }[]) {
  return ["", ...domains.map(domain => domain.id)].flatMap(domain => {
    const total = domain ? workflows.filter(workflow => workflow.domain === domain).length : workflows.length;
    return Array.from({ length: pageCount(total) }, (_, index) => ({ domain, page: index + 1 }));
  });
}

export function explorePaths(workflows: readonly { domain: string }[], domains: readonly { id: string }[], locale: Locale = "vi"): string[] {
  return explorePages(workflows, domains).map(({ domain, page }) => explorePagePath(domain, page, locale));
}

export function explorePagePath(domain = "", page = 1, locale: Locale = "vi"): string {
  return `/${locale}/explore/${domain ? `${domain}/` : ""}${page > 1 ? `page/${page}/` : ""}`;
}

/** The domain of a static route is not a filter; the same domain in the query
 * of the generic route is. */
export function hasActiveFilters(filters: Filters, routeDomain = ""): boolean {
  return Object.entries(filters).some(([name, value]) => value && !(name === "domain" && value === routeDomain));
}

const SORTS = ["title", "topic", "difficulty", "minutes"] as const;
export type ExploreSort = (typeof SORTS)[number];

/** `minutes` for the smallest first, `-minutes` for the largest. Anything else is the order of the library, or of relevance. */
export function parseExploreSort(value: string | null): string {
  return SORTS.some(column => value === column || value === `-${column}`) ? value as string : "";
}

/** Sorts a copy. Equal ones keep the order they had. */
export function sortExplore<T extends ExploreWorkflow>(workflows: readonly T[], sort: string, locale: Locale): readonly T[] {
  if (!sort) return workflows;
  const down = sort.startsWith("-");
  const column = sort.slice(down ? 1 : 0) as ExploreSort;
  const { topics, difficulties } = TAXONOMY;
  const value = (workflow: T) => column === "minutes" ? workflow.estimatedMinutes
    : column === "topic" ? topics.findIndex(({ id }) => id === workflow.topic) : difficulties.findIndex(({ id }) => id === workflow.difficulty);
  return workflows.toSorted((a, b) => (column === "title" ? a.title.localeCompare(b.title, locale) : value(a) - value(b)) * (down ? -1 : 1));
}

export function exploreDestination(filters: Filters, page = 1, keepGenericRoute = false, locale: Locale = "vi", sort = ""): string {
  const params = serializeFilters(filters);
  const domain = keepGenericRoute ? "" : filters.domain;
  if (domain) params.delete("domain");
  if (sort) params.set("sort", sort);
  if (!params.size) return explorePagePath(domain, page, locale);
  if (page > 1) params.set("page", String(page));
  return `${explorePagePath(domain, 1, locale)}?${params}`;
}

/** Where a URL that does not belong to the current static route should go:
 * unfiltered ?page=N links to their static page, filters to page one's route. */
export function exploreRedirect(filters: Filters, requested: number, route: { domain: string; page: number; total: number }, locale: Locale = "vi", sort = ""): string | undefined {
  if (sort || hasActiveFilters(filters, route.domain)) {
    return route.page > 1 ? exploreDestination(filters, requested, !route.domain, locale, sort) : undefined;
  }
  const page = Math.min(requested, pageCount(route.total));
  return route.page === 1 && page > 1 ? explorePagePath(route.domain, page, locale) : undefined;
}

const pageCount = (total: number) => Math.max(1, Math.ceil(total / EXPLORE_PAGE_SIZE));

// Count all matches before slicing. Keep the original array's catalog or
// keyword-ranking order, and clamp a stale URL to the last available page.
export function paginateExplore<T>(results: readonly T[], requested: number) {
  const totalPages = pageCount(results.length);
  const page = Math.min(totalPages, Math.max(1, requested));
  const offset = (page - 1) * EXPLORE_PAGE_SIZE;
  return { page, totalPages, workflows: results.slice(offset, offset + EXPLORE_PAGE_SIZE) };
}
