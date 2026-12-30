import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { filterWorkflows, parseFilters, TAXONOMY } from "@watlas/search";
import { readDiscovery } from "../catalog-discovery";
import {
  exploreDestination, EXPLORE_PAGE_SIZE, explorePages, explorePaths, exploreRedirect, hasActiveFilters, paginateExplore,
  parseExplorePage, parseExploreSort, projectExploreWorkflow, sortExplore
} from "./explore";

const workflows = readDiscovery().workflows;

describe("small Explore catalog projection", () => {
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

const filtersOf = (query: string) => parseFilters(new URLSearchParams(query));

describe("static Explore routes", () => {
  it("gives each published scope one route per 30 workflows", () => {
    const expected = ["", ...TAXONOMY.domains.map(domain => `${domain.id}/`)].flatMap(scope => {
      const count = workflows.filter(workflow => !scope || `${workflow.domain}/` === scope).length;
      return Array.from({ length: Math.ceil(count / 30) }, (_, i) => `/vi/explore/${scope}${i ? `page/${i + 1}/` : ""}`);
    });
    expect(explorePaths(workflows, TAXONOMY.domains)).toEqual(expected);
  });
  it.each([[30, 1, 1], [100, 4, 2], [300, 10, 4]])("lists each of %i workflows once per scope", (count, generic, perDomain) => {
    const rows = Array.from({ length: count }, (_, index) => ({ id: `w-${index}`, domain: TAXONOMY.domains[index % 3].id }));
    const paths = explorePaths(rows, TAXONOMY.domains);
    expect(paths).toHaveLength(generic + 3 * perDomain);
    expect(new Set(paths).size).toBe(paths.length);
    const pages = explorePages(rows, TAXONOMY.domains);
    for (const domain of ["", ...TAXONOMY.domains.map(item => item.id)]) {
      const scope = rows.filter(row => !domain || row.domain === domain);
      const slices = pages.filter(route => route.domain === domain).map(route => paginateExplore(scope, route.page));
      expect(slices.every(({ workflows: { length } }) => length > 0 && length <= EXPLORE_PAGE_SIZE)).toBe(true);
      expect(slices.flatMap(slice => slice.workflows)).toEqual(scope);
    }
  });
  it("orders pages within each scope and keeps page one of an empty domain", () => {
    expect(explorePaths(Array.from({ length: 31 }, () => ({ domain: "ai" })), [{ id: "ai" }, { id: "development" }])).toEqual([
      "/vi/explore/", "/vi/explore/page/2/", "/vi/explore/ai/", "/vi/explore/ai/page/2/", "/vi/explore/development/"
    ]);
  });
});

describe("static and filtered URL states", () => {
  it("uses static pages only without filters", () => {
    expect(exploreDestination(filtersOf(""))).toBe("/vi/explore/");
    expect(exploreDestination(filtersOf(""), 3)).toBe("/vi/explore/page/3/");
    expect(exploreDestination(filtersOf("domain=ai"), 3)).toBe("/vi/explore/ai/page/3/");
    expect(exploreDestination(filtersOf("domain=ai"), 3, true)).toBe("/vi/explore/?domain=ai&page=3");
  });
  it("treats a domain as a filter only outside its own route", () => {
    expect(hasActiveFilters(filtersOf("domain=ai"))).toBe(true);
    expect(hasActiveFilters(filtersOf("domain=ai"), "ai")).toBe(false);
    expect(hasActiveFilters(filtersOf("domain=ai&q=x"), "ai")).toBe(true);
    expect(hasActiveFilters(filtersOf("topic=unknown"))).toBe(false);
  });
  it("sends Phase 11 page links and filtered page-N URLs to the right route", () => {
    const generic = { domain: "", page: 1, total: 100 };
    const ai = { domain: "ai", page: 1, total: 40 };
    expect(exploreRedirect(filtersOf(""), 2, generic)).toBe("/vi/explore/page/2/");
    expect(exploreRedirect(filtersOf(""), 999, generic)).toBe("/vi/explore/page/4/");
    expect(exploreRedirect(filtersOf("domain=ai"), 9, ai)).toBe("/vi/explore/ai/page/2/");
    expect(exploreRedirect(filtersOf(""), 1, generic)).toBeUndefined();
    expect(exploreRedirect(filtersOf(""), 5, { ...generic, total: 30 })).toBeUndefined();
    expect(exploreRedirect(filtersOf("q=ai"), 5, generic)).toBeUndefined();
    expect(exploreRedirect(filtersOf("domain=ai"), 5, generic)).toBeUndefined();
    expect(exploreRedirect(filtersOf(""), 1, { ...generic, page: 3 })).toBeUndefined();
    expect(exploreRedirect(filtersOf("domain=ai&tool=llm"), 2, { ...generic, page: 3 })).toBe("/vi/explore/?domain=ai&tool=llm&page=2");
    expect(exploreRedirect(filtersOf("domain=ai&tool=llm"), 1, { ...ai, page: 2 })).toBe("/vi/explore/ai/?tool=llm");
  });
});

describe("order of the list", () => {
  const rows = [["b", 60, "advanced"], ["a", 30, "beginner"], ["c", 60, "beginner"]].map(([id, estimatedMinutes, difficulty]) =>
    ({ ...projectExploreWorkflow(workflows[0]), id, title: `Đ${id}`, estimatedMinutes, difficulty } as ReturnType<typeof projectExploreWorkflow>));
  const ids = (sort: string) => sortExplore(rows, sort, "vi").map(({ id }) => id).join("");
  it("sorts by each column both ways, keeps equal ones in place and never touches its source", () => {
    expect([ids(""), ids("title"), ids("-title"), ids("minutes"), ids("-minutes"), ids("difficulty"), ids("topic")]).toEqual(["bac", "abc", "cba", "abc", "bca", "acb", "bac"]);
    expect(rows.map(({ id }) => id).join("")).toBe("bac");
  });
  it("reads only known columns and stands beside the filters in the address", () => {
    expect(["minutes", "-title", "steps", "--title", "", null].map(parseExploreSort)).toEqual(["minutes", "-title", "", "", "", ""]);
    expect(exploreDestination(filtersOf(""), 1, false, "vi", "minutes")).toBe("/vi/explore/?sort=minutes");
    expect(exploreDestination(filtersOf("domain=ai&tool=llm"), 2, false, "vi", "-title")).toBe("/vi/explore/ai/?tool=llm&sort=-title&page=2");
    expect(exploreRedirect(filtersOf(""), 1, { domain: "", page: 2, total: 100 }, "vi", "minutes")).toBe("/vi/explore/?sort=minutes");
    expect(exploreRedirect(filtersOf(""), 2, { domain: "", page: 1, total: 100 }, "vi", "minutes")).toBeUndefined();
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
