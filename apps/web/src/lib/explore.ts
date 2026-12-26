import { type DiscoveryWorkflow, type ExploreWorkflow, type Filters, serializeFilters } from "@watlas/search";

export const EXPLORE_PAGE_SIZE = 30;

// Deliberately enumerate display and facet fields at the server boundary.
// Search aliases, ranking-only metadata and detailed prerequisites/outputs
// remain in their respective index or workflow pages, not this island.
export function projectExploreWorkflow(w: DiscoveryWorkflow): ExploreWorkflow {
  const { id, title, summary, domain, estimatedMinutes, topic, secondaryTopics, difficulty, intents, tools } = w;
  return { id, title, summary, domain, estimatedMinutes, topic, secondaryTopics, difficulty, intents, tools };
}

export function parseExplorePage(value: string | null): number {
  if (!value || !/^[1-9][0-9]*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) ? page : 1;
}

export function exploreDestination(filters: Filters, page = 1, keepGenericRoute = false): string {
  const params = serializeFilters(filters);
  const domain = keepGenericRoute ? "" : filters.domain;
  if (domain) params.delete("domain");
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/vi/explore/${domain ? `${domain}/` : ""}${query ? `?${query}` : ""}`;
}

// Count all matches before slicing. Keep the original array's catalog or
// keyword-ranking order, and clamp a stale URL to the last available page.
export function paginateExplore<T>(results: readonly T[], requested: number) {
  const totalPages = Math.max(1, Math.ceil(results.length / EXPLORE_PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, requested));
  const offset = (page - 1) * EXPLORE_PAGE_SIZE;
  return { page, totalPages, workflows: results.slice(offset, offset + EXPLORE_PAGE_SIZE) };
}
