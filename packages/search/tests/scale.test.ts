import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import type { Workflow } from "@watlas/contracts";
import MiniSearch, { type Options } from "minisearch";
import { describe, expect, test } from "vitest";
import {
  buildDiscovery, buildSearchIndex, filterWorkflows, loadSearchIndex, normalize,
  parseFilters, relatedWorkflows, searchDocuments,
  type DiscoveryDocument, type DiscoveryWorkflow, type ExploreWorkflow,
} from "../src/index";

// Read the actual reviewed metadata, not generated artifacts (standalone tests
// can run before content:build). Match the pipeline's sorted workflow ordering.
const root = new URL("../../../content-release/", import.meta.url);
const metadata = JSON.parse(readFileSync(new URL("discovery.json", root), "utf8"));
const catalog: Workflow[] = Object.keys(metadata.workflows).sort().map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, root), "utf8")));
const real = buildDiscovery(catalog, metadata);

// Phase 10 configuration kept as a reference for exact ranking/size parity.
const legacyOptions: Options<DiscoveryDocument> = {
  fields: ["title", "summary", "aliases", "domain", "topic", "intent", "tags", "tools"],
  storeFields: ["kind", "slug", "title", "summary", "href", "aliases", "domain", "topic", "intent", "tags", "tools"],
  processTerm: normalize,
  stringifyField: value => Array.isArray(value) ? value.join(" ") : String(value),
  searchOptions: { boost: { title: 5, aliases: 3, topic: 2, intent: 2 }, prefix: true, fuzzy: 0.15, combineWith: "AND" },
};

function legacyIndex(documents: readonly DiscoveryDocument[]) {
  const index = new MiniSearch(legacyOptions);
  index.addAll([...documents]);
  return JSON.stringify(index);
}

const hitFields = ["href", "id", "kind", "slug", "summary", "title"];
const gzip = (value: string) => gzipSync(value, { level: 9 }).length;

// Clone real workflow shapes with unique synthetic titles, summaries and
// aliases. These exercise 100/300 IDs and realistic term/field distributions,
// but are not independently authored workflows or production payload estimates.
function scale(count: number) {
  if (count === real.workflows.length) return real;
  const templates = real.documents.filter(document => document.kind === "workflow");
  const workflows: DiscoveryWorkflow[] = [];
  const documents: DiscoveryDocument[] = [];
  for (let i = 0; i < count; i++) {
    const template = real.workflows[i % templates.length];
    const doc = templates[i % templates.length];
    const id = `fixture-workflow-${i}`;
    const suffix = `Tình huống ${i} mô-đun ${i % 17}`;
    const title = `${template.title} — ${suffix}`;
    const summary = `${template.summary} Bài thử quy mô ${i}.`;
    const aliases = [...doc.aliases, `fixturecase${i}`];
    workflows.push({
      ...template, id, title, summary, aliases,
      relatedIds: i % 2 ? [`fixture-workflow-${(i + 1) % count}`] : [],
    });
    documents.push({ ...doc, id: `workflow:${id}`, slug: id, title, summary, aliases, href: `/vi/workflows/${id}/` });
  }
  return { workflows, documents: [...documents, ...real.documents.filter(d => d.kind !== "workflow")] };
}

const queries = [
  "kiểm thử", "kiem thu", "đánh giá", "danh gia", "kiểm", "prompt", "trien khai",
  "code review", "api", "automation", "newsletter", "viết bài", "viet bai",
  "developer", "AI Coding Agent", "cơ sở dữ liệu", "lập kế hoạch",
  "notexistzzqx", "prompt notexistzzqx", "  ", "synthetic unknown",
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

describe("compact search scale and rank parity", () => {
  test("removes duplicate display storage, keeps legacy index readable and rejects incomplete hits", () => {
    const doc = real.documents[0];
    const serialized = buildSearchIndex([doc]);
    const raw = JSON.parse(serialized);
    expect(Object.keys(Object.values<Record<string, unknown>>(raw.storedFields)[0]).sort()).toEqual(hitFields.filter(key => key !== "id"));
    const old = loadSearchIndex(legacyIndex([doc]));
    const current = loadSearchIndex(serialized);
    expect(searchDocuments(old, doc.title)).toEqual(searchDocuments(current, doc.title));
    expect(Object.keys(searchDocuments(current, doc.title)[0]).sort()).toEqual(hitFields);
    const malformed = Object.values<Record<string, unknown>>(raw.storedFields)[0];
    delete malformed.href;
    expect(() => searchDocuments(loadSearchIndex(JSON.stringify(raw)), doc.title)).toThrow(/Malformed search result/);
  });

  test.each([real.workflows.length, 100, 300])("preserves ranking and filters at %i workflows", count => {
    const { workflows, documents } = scale(count);
    const oldJson = legacyIndex(documents);
    const compactJson = buildSearchIndex(documents);
    expect(buildSearchIndex(documents)).toBe(compactJson);
    expect(Buffer.byteLength(compactJson)).toBeLessThan(Buffer.byteLength(oldJson));
    expect(gzip(compactJson)).toBeLessThan(gzip(oldJson));

    const old = MiniSearch.loadJSON(oldJson, legacyOptions);
    const loadAt = performance.now();
    const current = loadSearchIndex(compactJson);
    const loadMs = performance.now() - loadAt;
    expect(current.documentCount).toBe(documents.length);
    const terms = queries.concat(
      documents.slice(0, 12).map(d => d.title),
      documents.slice(0, 12).flatMap(d => d.aliases.slice(0, 1)),
      count > real.workflows.length ? [`fixturecase${count - 1}`, "fixturecase0"] : [],
    );
    const byId = new Map(documents.map(d => [d.id, d]));
    for (const query of terms) {
      const reference = old.search(query).map(({ id, score }) => ({ id, score }));
      expect(current.search(query).map(({ id, score }) => ({ id, score }))).toEqual(reference);
      expect(searchDocuments(current, query)).toEqual(reference.map(({ id }) => {
        const document = byId.get(id);
        if (!document) throw new Error("Unknown reference document");
        const { kind, slug, title, summary, href } = document;
        return { id, kind, slug, title, summary, href };
      }));
    }

    // Exercise the exact payload used by Explore, including relevance order.
    const projection: ExploreWorkflow[] = workflows.map(w => {
      const { id, domain, title, summary, topic, secondaryTopics, difficulty, intents, tools, estimatedMinutes } = w;
      return { id, domain, title, summary, topic, secondaryTopics, difficulty, intents, tools, estimatedMinutes };
    });
    const filters = parseFilters(new URLSearchParams("q=kiem+thu&domain=development"));
    const matches = searchDocuments(current, filters.q).filter(d => d.kind === "workflow").map(d => d.slug);
    expect(filterWorkflows(projection, filters, matches).map(w => w.id)).toEqual(filterWorkflows(workflows, filters, matches).map(w => w.id));

    // Timings are observational, not flaky CI assertions. Warm query search
    // excludes fetch and JSON load; 150 ms mobile end-to-end is not proven.
    const samples: number[] = [];
    for (let repeat = 0; repeat < 4; repeat++) {
      for (const query of queries) {
        const start = performance.now();
        searchDocuments(current, query);
        samples.push(performance.now() - start);
      }
    }
    console.log(`Search scale ${count} workflows/${documents.length} docs: legacy ${Buffer.byteLength(oldJson)} B raw/${gzip(oldJson)} B gzip9, compact ${Buffer.byteLength(compactJson)} B raw/${gzip(compactJson)} B gzip9; load ${loadMs.toFixed(2)} ms, warm p50/p95 ${quantile(samples, 0.5).toFixed(2)}/${quantile(samples, 0.95).toFixed(2)} ms (local Node)`);
  });

  test.each([real.workflows.length, 100, 300])("related ordering matches Phase 10 at %i workflows", count => {
    const { workflows } = scale(count);
    const sample = count === real.workflows.length ? workflows : workflows.filter((_w, i) => i % 13 === 0);
    for (const source of sample) {
      for (const limit of [0, 1, 3, 16, 24, 300]) {
        expect(relatedWorkflows(workflows, source.id, limit).map(w => w.id)).toEqual(referenceRelated(workflows, source.id, limit).map(w => w.id));
      }
    }
  });
});
