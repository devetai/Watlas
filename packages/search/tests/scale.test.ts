import { readdirSync, readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import type { Workflow } from "@watlas/contracts";
import { describe, expect, test } from "vitest";
import { buildDiscovery, normalize, relatedWorkflows, type DiscoveryWorkflow } from "../src/index";
import { PartitionedSearch, SearchRevisionError } from "../src/partition";
import { growDiscovery } from "./support/corpus";
import { openBaseline, openClient, openPartitioned, toResult } from "./support/partitioned";

// Read the actual reviewed content, not generated artifacts (standalone tests
// can run before content:build). Match the pipeline's sorted workflow ordering.
const root = new URL("../../../content-release/", import.meta.url);
const metadata = JSON.parse(readFileSync(new URL("discovery.json", root), "utf8"));
const catalog: Workflow[] = Object.keys(metadata.workflows).sort().map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, root), "utf8")));
const real = buildDiscovery(catalog, metadata);
const text = catalog.flatMap(({ id }) => readdirSync(new URL(`${id}/vi/`, root)).map(name =>
  readFileSync(new URL(`${id}/vi/${name}`, root), "utf8")));
const scale = (count: number) => count === real.workflows.length ? real : growDiscovery(real, text, count);
// The published library and the larger reviewed tiers.
const sizes = [real.workflows.length, ...[100, 300].filter(count => count > real.workflows.length)];
const gzip = (value: string) => gzipSync(value, { level: 9 }).length;

const queries = [
  "kiểm thử", "kiem thu", "đánh giá", "danh gia", "kiểm", "prompt", "trien khai",
  "code review", "api", "automation", "newsletter", "viết bài", "viet bai",
  "developer", "AI Coding Agent", "cơ sở dữ liệu", "lập kế hoạch", "đặc tả", "ĐẶC TẢ",
  // typos, single letters, punctuation and repeated terms
  "automaton", "promt", "develper", "a", "đ", "c", "th", "ai, ai!", "review/code", "kiem kiem thu",
  "notexistzzqx", "prompt notexistzzqx", "  ", "---", "synthetic unknown", "x".repeat(240),
];

function referenceRelated(workflows: readonly DiscoveryWorkflow[], id: string, limit: number) {
  const source = workflows.find(w => w.id === id);
  if (!source || limit <= 0) return [];
  const explicit = source.relatedIds.flatMap(related => {
    const w = workflows.find(item => item.id === related && item.id !== id);
    return w ? [w] : [];
  });
  const excluded = new Set([id, ...explicit.map(w => w.id)]);
  const overlap = (a: string[], b: string[]) => {
    const seen = new Set(b);
    return a.filter(value => seen.has(value)).length;
  };
  const ranked = workflows.filter(w => !excluded.has(w.id)).map(w => ({
    w, score: [
      overlap([source.topic, ...source.secondaryTopics], [w.topic, ...w.secondaryTopics]),
      overlap(source.intents, w.intents), overlap(source.tags, w.tags),
      overlap(source.tools, w.tools), Number(source.domain === w.domain),
    ],
  })).filter(item => item.score.some(Boolean)).sort((a, b) => {
    for (let i = 0; i < a.score.length; i++) {
      const diff = b.score[i] - a.score[i];
      if (diff) return diff;
    }
    return a.w.id.localeCompare(b.w.id, "en");
  });
  return [...explicit, ...ranked.map(item => item.w)].slice(0, limit);
}

function quantile(samples: number[], q: number) {
  return samples.sort((a, b) => a - b)[Math.ceil(samples.length * q) - 1];
}

// Force every layout: production defaults, sharded at the production size and
// pathologically small shards (one or a few terms each).
const layouts = { production: undefined, sharded: { inline: 0, shard: 4_096 }, tiny: { inline: 0, shard: 256 } };

describe("partitioned search keeps Phase 11 results", () => {
  test.each(sizes.flatMap(count => Object.keys(layouts).map(layout => [count, layout as keyof typeof layouts] as const)))(
    "%i workflows, %s layout: same results in the same order", (count, layout) => {
      const { documents } = scale(count);
      const baseline = openBaseline(documents);
      const partitioned = openPartitioned(documents, layouts[layout]);
      if (layout !== "production") expect(partitioned.assets.shards.length).toBeGreaterThan(1);
      const terms = queries.concat(
        documents.flatMap((document, i) => i % Math.ceil(count / 60) === 0
          ? [document.title, document.aliases[0] ?? "", document.title.slice(0, 5), normalize(document.summary).split(" ").slice(2, 5).join(" ")] : []),
      );
      let nonEmpty = 0;
      for (const query of terms) {
        const expected = baseline.search(query);
        nonEmpty += Number(expected.length > 0);
        expect(partitioned.search(query), query).toEqual(expected);
      }
      expect(nonEmpty).toBeGreaterThan(100);
    });

  test("English words are ranked like the complete index too", () => {
    const { documents } = scale(300);
    const baseline = openBaseline(documents, "en");
    const partitioned = openPartitioned(documents, layouts.sharded, "en");
    let found = 0;
    for (const query of [...queries, "code reviews", "writing prompts", "how do I test an API?", "debugging", "agents", "content"]) {
      const expected = baseline.search(query);
      found += Number(expected.length > 0);
      expect(partitioned.search(query), query).toEqual(expected);
    }
    expect(found).toBeGreaterThan(15);
  });

  test("each query is correct from a cold client, not only after other shards happen to be loaded", () => {
    const { documents } = scale(300);
    const baseline = openBaseline(documents);
    const { assets } = openPartitioned(documents, layouts.sharded);
    for (const query of queries) expect(openClient(documents, assets).search(query), query).toEqual(baseline.search(query));
  });

  test("builds are deterministic and small corpora need no second request", () => {
    const small = real.documents.slice(0, 40);
    const { assets } = openPartitioned(small);
    expect(openPartitioned(small).assets).toEqual(assets);
    expect(assets.shards).toEqual([]);
    expect(gzip(assets.core)).toBeLessThan(gzip(openBaseline(small).serialized));
    expect(openPartitioned(real.documents).assets).toEqual(openPartitioned(real.documents).assets);
    expect(openPartitioned(scale(300).documents).assets.shards.length).toBeGreaterThan(1);
  });

  test("reports payload and latency evidence for each corpus", () => {
    for (const count of sizes) {
      const { documents } = scale(count);
      const baseline = gzip(openBaseline(documents).serialized);
      const { assets } = openPartitioned(documents);
      const transfers: number[] = [];
      const latencies: number[] = [];
      for (const query of queries) {
        const client = openClient(documents, assets);
        const started = performance.now();
        client.search(query);
        latencies.push(performance.now() - started);
        transfers.push([...client.loaded].reduce((sum, shard) => sum + gzip(assets.shards[shard]), 0));
      }
      console.log(`Search ${count}: Phase 11 index ${baseline} B; core ${gzip(assets.core)} B, ${assets.shards.length} shards, ` +
        `shard transfer p50/p95 ${quantile(transfers, 0.5)}/${quantile(transfers, 0.95)} B; first query p50/p95 ` +
        `${quantile(latencies, 0.5).toFixed(1)}/${quantile(latencies, 0.95).toFixed(1)} ms (gzip 9, local Node)`);
      for (const transfer of transfers) expect(gzip(assets.core) + transfer).toBeLessThan(baseline);
    }
  });
});

describe("partitioned search never returns partial or damaged results", () => {
  const { documents } = scale(300);
  const { assets } = openPartitioned(documents, layouts.sharded);
  const results = documents.map(toResult);
  const open = (core: unknown = JSON.parse(assets.core)) => new PartitionedSearch(core, results, "test-revision");

  test("refuses to search while any required shard is missing", () => {
    const engine = open();
    const needed = engine.missingShards("kiem thu");
    expect(needed.length).toBeGreaterThan(1);
    for (const shard of needed) {
      expect(() => engine.search("kiem thu")).toThrow(/not loaded/);
      engine.addShard(shard, JSON.parse(assets.shards[shard]));
    }
    expect(engine.search("kiem thu")).toEqual(openBaseline(documents).search("kiem thu"));
    expect(engine.missingShards("  ")).toEqual([]);
    expect(engine.missingShards("notexistzzqx")).toEqual([]);
    expect(engine.search("notexistzzqx")).toEqual([]);
  });

  test("rejects data of another deployment before anything else", () => {
    const engine = open();
    const [shard] = engine.missingShards("prompt");
    expect(() => engine.addShard(shard, { ...JSON.parse(assets.shards[shard]), revision: "other" })).toThrow(SearchRevisionError);
    expect(engine.missingShards("prompt")).toContain(shard);
    expect(() => new PartitionedSearch({ ...JSON.parse(assets.core), documentCount: 1 }, results, "newer")).toThrow(SearchRevisionError);
  });

  test("rejects malformed cores and shards without applying them", () => {
    const core = JSON.parse(assets.core);
    for (const change of [
      { format: 1 }, { revision: "" }, { documentCount: 1 }, { terms: "" }, { terms: [] }, { terms: `${core.terms} ` }, { terms: `${core.terms} ${core.terms.split(" ")[0]}` },
      { terms: core.terms.split(" ").slice(1).join(" "), bounds: ["zzz"] }, { bounds: [] }, { bounds: [...core.bounds].reverse() },
      { fieldLength: core.fieldLength.slice(1) }, { fieldLength: core.fieldLength.map((column: string, i: number) => i ? column : column.slice(column.indexOf(" ") + 1)) },
      { fieldLength: core.fieldLength.map((column: string, i: number) => i ? column : column.replace(/\d+$/, "x")) }, { averageFieldLength: [null] }, { postings: "" },
    ]) expect(() => open({ ...core, ...change }), JSON.stringify(Object.keys(change))).toThrow(/Malformed search data/);
    for (const value of [null, [], "text", 3]) expect(() => open(value)).toThrow(/Malformed search data/);

    const engine = open();
    const [shard] = engine.missingShards("prompt");
    const valid = JSON.parse(assets.shards[shard]);
    const posting = (value: unknown) => ({ ...valid, postings: [value, ...valid.postings.split(" ").slice(1)].join(" ") });
    for (const broken of [
      null, {}, { ...valid, shard: shard + 1 }, { ...valid, postings: valid.postings.split(" ").slice(1).join(" ") }, { ...valid, postings: null },
      { ...valid, postings: valid.postings.split(" ") }, posting(""), posting("0"), posting("a"), posting("0i"), posting("0A"), posting("0a1"),
      posting(`${documents.length}a`), posting(`${"9".repeat(30)}a`), posting("1a0a"), posting("-1a"), posting("0a|1a"),
    ]) {
      expect(() => engine.addShard(shard, broken)).toThrow(/Malformed search data/);
      expect(engine.missingShards("prompt")).toContain(shard);
    }
    engine.addShard(shard, valid);
    expect(engine.missingShards("prompt")).not.toContain(shard);
  });
});

describe("related workflows at scale", () => {
  test.each(sizes)("related ordering matches Phase 10 at %i workflows", count => {
    const { workflows } = scale(count);
    const sample = count === real.workflows.length ? workflows : workflows.filter((_w, i) => i % 13 === 0);
    for (const source of sample) {
      for (const limit of [0, 1, 3, 16, 24, 300]) {
        expect(relatedWorkflows(workflows, source.id, limit).map(w => w.id)).toEqual(referenceRelated(workflows, source.id, limit).map(w => w.id));
      }
    }
  });
});
