import { describe, expect, it } from "vitest";
import { CATALOG_FORMAT, packCatalog, parseCatalog, type CatalogData } from "../src/index";

const entry = (id: string) => ({ id, title: `Tiêu đề "${id}", 0 1`, summary: "Tóm tắt" });
const catalog: CatalogData = {
  format: CATALOG_FORMAT, revision: "r1",
  workflows: [
    { ...entry("one"), domain: "ai", estimatedMinutes: 30, topic: "rag", secondaryTopics: [], difficulty: "beginner", intents: ["design"], tools: ["llm", "git"] },
    { ...entry("two"), domain: "development", estimatedMinutes: 90, topic: "testing", secondaryTopics: ["rag", "ci-cd"], difficulty: "beginner", intents: ["review", "design"], tools: [] },
  ],
  collections: [entry("set")], guides: [],
};
const packed = () => JSON.parse(JSON.stringify(packCatalog(catalog)));

describe("catalog file format", () => {
  it("is lossless, also without entries", () => {
    expect(parseCatalog(packed())).toEqual(catalog);
    const empty = { ...catalog, workflows: [], collections: [] };
    expect(parseCatalog(JSON.parse(JSON.stringify(packCatalog(empty))))).toEqual(empty);
  });
  it.each<[string, (data: ReturnType<typeof packed>) => void]>([
    ["old format", d => { d.format = 1; }], ["missing revision", d => { d.revision = ""; }], ["missing list", d => { delete d.guides; }],
    ["row objects", d => { d.workflows = catalog.workflows; }], ["short column", d => { d.workflows.title.pop(); }],
    ["missing column", d => { delete d.workflows.summary; }], ["empty title", d => { d.collections.title = [""]; }],
    ["duplicate ID", d => { d.workflows.id = ["one", "one"]; }], ["invalid ID", d => { d.workflows.id[0] = "../x"; }],
    ["short facet", d => { d.workflows.topic[1] = "0"; }], ["index outside the facet", d => { d.workflows.topic[1] = "0 9"; }],
    ["property name as index", d => { d.workflows.topic[1] = "0 length"; }], ["empty required facet", d => { d.workflows.topic[1] = "0 "; }],
    ["two values in a single facet", d => { d.workflows.topic[1] = "0 0,1"; }], ["unknown domain", d => { d.workflows.domain[0] = "ai other"; }],
    ["untyped minutes", d => { d.workflows.estimatedMinutes[0] = "30"; }],
  ])("rejects %s", (_name, damage) => {
    const data = packed();
    damage(data);
    expect(() => parseCatalog(data)).toThrow("Malformed catalog data");
  });
});
