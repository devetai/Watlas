import { describe, expect, it, test } from "vitest";
import { localizeDiscovery, normalize, normalizeEnglish, TAXONOMY, taxonomyFor, type DiscoveryWorkflow } from "../src/index";
import english from "../src/taxonomy.en.json";
import { buildSearchAssets } from "../src/build";
import { PartitionedSearch } from "../src/partition";
import { toResult } from "./support/partitioned";

const entry = (id: string, title: string, summary: string, aliases: string[], topic: string): DiscoveryWorkflow => ({
  id, title, summary, aliases, topic, domain: "development", estimatedMinutes: 30, secondaryTopics: [], difficulty: "beginner",
  intents: [], audiences: [], tags: [], tools: [], relatedIds: [], prerequisites: [], outputs: [],
} as unknown as DiscoveryWorkflow);
const workflows = [
  entry("debug", "Reproduce and isolate a software bug", "Turn a bug report into a minimal reproduction.", ["debugging"], "debugging"),
  entry("review", "Review code with AI", "Find bugs backed by evidence before you merge.", ["code reviews"], "code-review"),
  entry("api", "Design an API contract", "Agree on requests, responses, and errors.", ["API contracts"], "api-design"),
];
function open(locale: string) {
  const { documents } = localizeDiscovery(locale, workflows, [], []);
  const assets = buildSearchAssets(documents, "r", undefined, locale);
  const engine = new PartitionedSearch(JSON.parse(assets.core), documents.map(toResult), "r", locale);
  return (query: string) => {
    for (const shard of engine.missingShards(query)) engine.addShard(shard, JSON.parse(assets.shards[shard] as string));
    return engine.search(query).map(({ href }) => href);
  };
}

describe("words of an English query", () => {
  it.each([["Bugs", "bug"], ["queries", "query"], ["branches", "branch"], ["caches", "cach"], ["statuses", "status"], ["indexes", "index"],
    ["process", "process"], ["analysis", "analysis"], ["status", "status"], ["css", "css"], ["cookies", "cooki"], ["cookie", "cooki"], ["Résumé", "resum"], ["releases", "releas"], ["release", "releas"],
    ["code", "code"], ["coding", "code"], ["coder", "code"], ["write", "writ"], ["writing", "writ"], ["writers", "writ"], ["debugging", "debug"], ["debugger", "debug"],
    ["designing", "design"], ["reviewer", "review"], ["planning", "plan"], ["processing", "process"], ["adding", "add"], ["string", "string"], ["server", "server"], ["thing", "thing"]])(
    "reads %s as %s", (word, term) => { expect(normalizeEnglish(word)).toBe(term); });
  it("leaves out words that name no task, and only those", () => {
    for (const word of ["how", "to", "The", "my", "s", "t", "about", "better", "making", "makes", "needs", "getting"]) expect(normalizeEnglish(word), word).toBe(false);
    for (const word of ["test", "not", "go", "c", "r", "no"]) expect(normalizeEnglish(word), word).not.toBe(false);
  });
  it("changes nothing in Vietnamese", () => {
    expect([normalize("Đánh"), normalize("the"), normalize("bugs")]).toEqual(["danh", "the", "bugs"]);
  });
});

describe("search in English", () => {
  const search = open("en");
  test("finds singular, plural and whole sentences, and links inside the language", () => {
    for (const query of ["software bugs", "how do I reproduce a bug?", "REPRODUCE bugs", "reproducing bugs", "better debugging"]) expect(search(query)[0], query).toBe("/en/workflows/debug/");
    expect(search("api contracts")[0]).toBe("/en/workflows/api/");
    expect(search("AI's code review")[0]).toBe("/en/workflows/review/");
  });
  test("finds a page by the English name of its topic, never by the Vietnamese one", () => {
    const topic = taxonomyFor("en").topics.find(({ id }) => id === "code-review");
    expect(search(topic?.label ?? "")).toContain("/en/workflows/review/");
    expect(search("gỡ lỗi")).toEqual([]);
    expect(open("vi")("debugging")[0]).toBe("/vi/workflows/debug/");
  });
  test("a query of filler words finds nothing instead of everything", () => { expect(search("how to")).toEqual([]); });
});

describe("taxonomy labels", () => {
  test("name exactly the IDs of the one taxonomy, in the same order", () => {
    for (const [list, items] of Object.entries(TAXONOMY)) {
      const labels = (english as Record<string, Record<string, string>>)[list] ?? {};
      expect(Object.keys(labels).sort(), list).toEqual(items.map(({ id }) => id).sort());
      expect(new Set(Object.values(labels)).size, list).toBe(items.length);
      expect(taxonomyFor("en")[list as keyof typeof TAXONOMY].map(({ id }) => id)).toEqual(items.map(({ id }) => id));
      for (const label of Object.values(labels)) expect(label).not.toMatch(/[\u0103\u0111\u01A1\u01B0\u1EA0-\u1EF9]/i);
    }
  });
  test("an unknown language is an error, not a silent fallback", () => { expect(() => taxonomyFor("fr")).toThrow("No taxonomy"); });
});
