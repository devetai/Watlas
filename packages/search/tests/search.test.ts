import { describe, expect, test } from "vitest";
import type { Workflow } from "@watlas/contracts";
import {
  buildDiscovery, buildSearchIndex, loadSearchIndex, searchDocuments, normalize,
  parseFilters, serializeFilters, filterWorkflows, relatedWorkflows,
  type DiscoveryDocument, type DiscoveryWorkflow, type Collection, type Guide,
} from "../src/index";

function workflow(id: string, domain: Workflow["domain"], title: string, estimatedMinutes = 30, aliases: string[] = []): Workflow {
  return {
    id, domain, title, estimatedMinutes, aliases,
    summary: "Một quy trình kỹ thuật", schemaVersion: 1, version: "1.0.0", progressVersion: 1, entryNode: "start",
    nodes: [{id: "start", type: "start", label: "Bắt đầu"}, {id: "end", type: "end", label: "Kết thúc"}],
    edges: [{id: "edge", source: "start", target: "end"}],
  };
}

const workflows = [
  workflow("feature", "development", "Phát triển tính năng với Đặc tả", 45, ["coding", "AI coding"]),
  workflow("blog", "content-creation", "Viết bài kỹ thuật", 30, ["technical writing", "blog"]),
  workflow("review", "development", "Review mã nguồn", 60, ["code review"]),
  workflow("setup", "development", "Thiết lập coding agent", 61),
];
function meta(): {
  workflows: Record<string, Pick<DiscoveryWorkflow, "topic" | "secondaryTopics" | "difficulty" | "intents" | "audiences" | "tags" | "tools" | "relatedIds" | "prerequisites" | "outputs">>;
  collections: Collection[];
  guides: Guide[];
} {
  return {
    workflows: {
      feature: {
        topic: "feature-development", secondaryTopics: [], difficulty: "intermediate",
        intents: ["implement"], audiences: ["developer"], tags: ["testing"], tools: ["ai-coding-agent"], relatedIds: ["blog"], prerequisites: ["Môi trường thử"], outputs: ["Bản kiểm chứng"],
      },
      blog: {
        topic: "technical-writing", secondaryTopics: [], difficulty: "beginner",
        intents: ["publish"], audiences: ["developer", "tech-creator"], tags: ["writing"], tools: [], relatedIds: [], prerequisites: ["Môi trường thử"], outputs: ["Bản kiểm chứng"],
      },
      review: {
        topic: "code-review", secondaryTopics: ["feature-development"], difficulty: "advanced",
        intents: ["implement"], audiences: ["developer"], tags: ["testing"], tools: ["ai-coding-agent"], relatedIds: [], prerequisites: ["Môi trường thử"], outputs: ["Bản kiểm chứng"],
      },
      setup: {
        topic: "agent-setup", secondaryTopics: [], difficulty: "beginner",
        intents: ["implement"], audiences: ["developer"], tags: [], tools: ["ai-coding-agent"], relatedIds: [], prerequisites: ["Môi trường thử"], outputs: ["Bản kiểm chứng"],
      },
    },
    collections: [{
      id: "developer-toolkit", title: "Developer Toolkit", summary: "Quy trình lập trình", aliases: ["lập trình"], workflowIds: ["feature", "review"],
    }],
    guides: [{
      id: "start", title: "Bắt đầu với Watlas", summary: "Hướng dẫn đọc workflow", aliases: ["getting started"],
      sections: [{title: "Lựa chọn", paragraphs: ["Chọn quy trình phù hợp."]}],
    }],
  };
}
const data = buildDiscovery(workflows, meta());
const wf = (params: string, matchedIds?: string[]) => filterWorkflows(data.workflows, parseFilters(new URLSearchParams(params)), matchedIds).map(w => w.id);

describe("private demo discovery metadata", () => {
  test("projects discovery fields without graph and serializes all three types", () => {
    const docIds = data.documents.map(d => d.id);
    expect(docIds).toEqual(["workflow:feature", "workflow:blog", "workflow:review", "workflow:setup", "collection:developer-toolkit", "guide:start"]);
    expect(data.workflows[0]).not.toHaveProperty("nodes");
    expect(data.workflows[0]).not.toHaveProperty("edges");
    expect(data.documents[0]).not.toHaveProperty("nodes");
    expect(data.documents[0].href).toBe("/vi/workflows/feature/");
    expect(data.documents.at(-1)?.href).toBe("/vi/guides/start/");
    expect(data.workflows.find(w => w.id === "blog")?.tools).toEqual([]);
    expect(data.collections[0].workflowIds).toEqual(["feature", "review"]);
  });
  test("rejects missing, orphan or unrelated metadata keys", () => {
    const missing = meta();
    Reflect.deleteProperty(missing.workflows, "blog");
    expect(() => buildDiscovery(workflows, missing)).toThrow(/workflow registry/);
    const extra = meta();
    Reflect.set(extra.workflows, "orphan", extra.workflows.blog);
    expect(() => buildDiscovery(workflows, extra)).toThrow(/workflow registry/);
    Reflect.set(extra.workflows.blog, "domain", "development");
    expect(() => buildDiscovery(workflows, extra)).toThrow();
  });
  test("rejects unknown taxonomy, cross-domain primary or secondary topic", () => {
    const m = meta();
    m.workflows.blog.topic = "feature-development";
    expect(() => buildDiscovery(workflows, m)).toThrow(/topic/);
    m.workflows.blog.topic = "technical-writing";
    m.workflows.feature.secondaryTopics = ["technical-writing"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/secondary topics/);
    m.workflows.feature.secondaryTopics = [];
    m.workflows.blog.tools = ["nonexistent-tool"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/tools/);
  });
  test("rejects duplicate secondary primary and self/bad references", () => {
    const m = meta();
    m.workflows.feature.secondaryTopics = ["feature-development"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/secondary topics/);
    m.workflows.feature.secondaryTopics = ["code-review", "code-review"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/duplicate IDs/);
    m.workflows.feature.secondaryTopics = [];
    m.workflows.feature.relatedIds = ["feature"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/self-related/);
    m.workflows.feature.relatedIds = ["absent"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/related/);
  });
  test("rejects empty/nonexistent collection members and empty guide sections", () => {
    const m = meta();
    m.collections[0].workflowIds = ["missing"];
    expect(() => buildDiscovery(workflows, m)).toThrow(/collection workflows/);
    m.collections[0].workflowIds = [];
    expect(() => buildDiscovery(workflows, m)).toThrow(/collection workflows/);
    m.collections[0].workflowIds = ["feature"];
    m.guides[0].sections = [];
    expect(() => buildDiscovery(workflows, m)).toThrow(/empty guide/);
  });
  test("enforces stable collection and guide slug bounds and excludes constructor", () => {
    const m = meta();
    m.collections[0].id = "a".repeat(65);
    expect(() => buildDiscovery(workflows, m)).toThrow(/collections/);
    m.collections[0].id = "valid";
    m.guides[0].id = "constructor";
    expect(() => buildDiscovery(workflows, m)).toThrow(/guides/);
  });
  test("permits collection and guide IDs shared with workflow because index IDs are namespaced", () => {
    const m = meta();
    m.collections[0].id = "feature";
    m.guides[0].id = "feature";
    const docs = buildDiscovery(workflows, m).documents;
    expect(new Set(docs.map(d => d.id)).size).toBe(docs.length);
    expect(() => buildSearchIndex(docs)).not.toThrow();
  });
});

describe("Vietnamese keyword search", () => {
  const serialized = buildSearchIndex(data.documents);
  const index = loadSearchIndex(serialized);
  test("normalizes decomposed marks, case, and đ", () => {
    expect(normalize("ĐẶC TẢ")).toBe("dac ta");
    expect(normalize("Vie\u0323\u0302t")).toBe("viet");
    expect(normalize("đường")).toBe("duong");
    expect(searchDocuments(index, "dac ta")[0].slug).toBe("feature");
    expect(searchDocuments(index, "ĐẶC TẢ")[0].slug).toBe("feature");
  });
  test("finds technical aliases across collections and guides and workflow", () => {
    expect(searchDocuments(index, "getting started").some(d => d.kind === "guide")).toBe(true);
    expect(searchDocuments(index, "developer toolkit")[0].kind).toBe("collection");
    expect(searchDocuments(index, "technical writing")[0].slug).toBe("blog");
    expect(searchDocuments(index, "kiem thu").some(d => d.slug === "feature")).toBe(true);
    expect(searchDocuments(index, "triển khai").some(d => d.slug === "review")).toBe(true);
    expect(searchDocuments(index, "AI Coding Agent").some(d => d.slug === "feature")).toBe(true);
  });
  test("title ranking outweights equivalent terms in summary", () => {
    const doc = (slug: string, title: string, summary: string): DiscoveryDocument => ({
      id: `guide:${slug}`, slug, kind: "guide", title, summary, href: `/vi/guides/${slug}/`, aliases: [],
    });
    const index = loadSearchIndex(buildSearchIndex([doc("summary", "Hướng dẫn", "Kiểm thử"), doc("title", "Kiểm thử", "Hướng dẫn")]));
    expect(searchDocuments(index, "kiem thu")[0].slug).toBe("title");
  });
  test("search is AND, empty/no-match returns no results", () => {
    expect(searchDocuments(index, "  ")).toEqual([]);
    expect(searchDocuments(index, "notexistzxyq")).toEqual([]);
    expect(searchDocuments(index, "blog notexistzxyq")).toEqual([]);
    expect(searchDocuments(index, "viet bai").some(d => d.slug === "blog")).toBe(true);
  });
  test("serialized index excludes graph, session, normalized workflow content", () => {
    expect(serialized).not.toContain("entryNode");
    expect(serialized).not.toContain("progressVersion");
    expect(serialized).not.toContain("workflowIds");
    expect(serialized).not.toContain("sections");
    expect(searchDocuments(index, "blog")[0]).toMatchObject({kind: "workflow", slug: "blog", href: "/vi/workflows/blog/"});
    expect(() => loadSearchIndex("not json")).toThrow();
  });
});

describe("URL facets and relevance", () => {
  test("stable roundtrip with Vietnamese query and valid filter values", () => {
    const params = new URLSearchParams("q=+kiểm+thử+&domain=development&topic=feature-development&difficulty=advanced&intent=implement&duration=30-to-60&tool=ai-coding-agent");
    const parsed = parseFilters(params);
    expect(parsed.q).toBe("kiểm thử");
    expect(parseFilters(serializeFilters(parsed))).toEqual(parsed);
    expect(serializeFilters(parsed).get("topic")).toBe("feature-development");
  });
  test("drops unknown and conflicting URL facets", () => {
    const parsed = parseFilters(new URLSearchParams("domain=development&topic=technical-writing&difficulty=expert&tool=UNKNOWN&intent=bogus&duration=0&junk=yes"));
    expect(serializeFilters(parsed).toString()).toBe("domain=development");
    expect(parseFilters(new URLSearchParams(`q=${"x".repeat(201)}`)).q.length).toBe(200);
  });
  test("facets intersect and primary or secondary topic may match", () => {
    expect(wf("domain=development&topic=feature-development")).toEqual(["feature", "review"]);
    expect(wf("domain=development&topic=feature-development&difficulty=advanced&duration=30-to-60&tool=ai-coding-agent&intent=implement")).toEqual(["review"]);
    expect(wf("domain=content-creation&tool=ai-coding-agent")).toEqual([]);
  });
  test("duration boundaries are non-overlapping", () => {
    expect(wf("duration=up-to-30")).toEqual(["blog"]);
    expect(wf("duration=30-to-60")).toEqual(["feature", "review"]);
    expect(wf("duration=over-60")).toEqual(["setup"]);
  });
  test("keyword relevance order intersects facets and handles stale matches", () => {
    expect(wf("q=code&domain=development", ["review", "blog", "feature", "feature", "ghost"])).toEqual(["review", "feature"]);
    expect(wf("q=code")).toEqual([]);
  });
  test("lower-priority overlaps cannot outweigh topic in related ranking", () => {
    const source = {...data.workflows[0], relatedIds: [], prerequisites: ["Môi trường thử"], outputs: ["Bản kiểm chứng"], intents: ["implement", "publish"], tags: ["planning", "testing", "writing", "code-review"]};
    const topical = {...data.workflows[2], intents: [], tags: [], tools: []};
    const weak = {...data.workflows[3], intents: source.intents, tags: source.tags, tools: source.tools};
    expect(relatedWorkflows([source, weak, topical], source.id).map(w => w.id)).toEqual(["review", "setup"]);
  });
  test("related editorial first then same topic and semantic facets", () => {
    expect(relatedWorkflows(data.workflows, "feature").map(w => w.id)).toEqual(["blog", "review", "setup"]);
    expect(relatedWorkflows(data.workflows, "blog")).toEqual([]);
    expect(relatedWorkflows(data.workflows, "not-found")).toEqual([]);
    expect(relatedWorkflows(data.workflows, "feature", 1).map(w => w.id)).toEqual(["blog"]);
  });
});
