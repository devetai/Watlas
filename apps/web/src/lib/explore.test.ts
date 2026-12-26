import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { filterWorkflows, parseFilters } from "@watlas/search";
import { readDiscovery } from "../catalog-discovery";
import { exploreDestination, EXPLORE_PAGE_SIZE, paginateExplore, parseExplorePage, projectExploreWorkflow } from "./explore";

const workflows = readDiscovery().workflows;

describe("small Explore hydration payload", () => {
  it("includes every field needed by rendering and facets, not unrelated metadata", () => {
    const projected = workflows.map(projectExploreWorkflow);
    expect(Object.keys(projected[0]).sort()).toEqual([
      "difficulty", "domain", "estimatedMinutes", "id", "intents", "secondaryTopics", "summary", "title", "tools", "topic"
    ]);
    const fullBytes = gzipSync(JSON.stringify(workflows), { level: 9 }).length;
    const projectedBytes = gzipSync(JSON.stringify(projected), { level: 9 }).length;
    expect(projectedBytes).toBeLessThan(fullBytes * 0.7);
    const queries = [
      "", "domain=ai", "domain=development&topic=debugging", "difficulty=advanced",
      "duration=30-to-60&intent=review", "tool=llm&q=ai", "domain=content-creation&topic=technical-writing"
    ];
    const reversedIds = workflows.map(w => w.id).reverse();
    for (const query of queries) {
      const filters = parseFilters(new URLSearchParams(query));
      expect(filterWorkflows(projected, filters, reversedIds).map(w => w.id))
        .toEqual(filterWorkflows(workflows, filters, reversedIds).map(w => w.id));
    }
  });
});

describe("bounded Explore pagination", () => {
  it.each([30, 100, 300])("covers all %i results exactly once in ranking order", count => {
    const rows = Array.from({ length: count }, (_, index) => `workflow-${count - index}`);
    const pages = Math.ceil(count / EXPLORE_PAGE_SIZE);
    const all = Array.from({ length: pages }, (_, index) => paginateExplore(rows, index + 1));
    expect(all.every(p => p.workflows.length <= EXPLORE_PAGE_SIZE && p.totalPages === pages)).toBe(true);
    expect(all.flatMap(p => p.workflows)).toEqual(rows);
    expect(paginateExplore(rows, 999).page).toBe(pages);
    expect(paginateExplore([], 999)).toEqual({ page: 1, totalPages: 1, workflows: [] });
  });
  it("round-trips page with validated filters; page one omits redundant state", () => {
    const filters = parseFilters(new URLSearchParams("domain=development&topic=debugging&q=kiem+thu"));
    const destination = exploreDestination(filters, 2);
    expect(destination).toBe("/vi/explore/development/?q=kiem+thu&topic=debugging&page=2");
    expect(parseExplorePage(new URLSearchParams(destination.split("?")[1]).get("page"))).toBe(2);
    expect(exploreDestination(filters)).not.toContain("page=");
    expect(exploreDestination(filters, 2, true)).toBe("/vi/explore/?q=kiem+thu&domain=development&topic=debugging&page=2");
    for (const value of [null, "", "-1", "0", "01", "1.5", "NaN", "1e8", "9007199254740992"]) {
      expect(parseExplorePage(value)).toBe(1);
    }
  });
});
