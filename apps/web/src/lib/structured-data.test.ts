import { describe, expect, it } from "vitest";
import { readDiscovery, relatedCollections } from "../catalog-discovery";
import { breadcrumbs, collectionPage, serializeStructuredData, workflowResource } from "./structured-data";

const { workflows, collections } = readDiscovery();
const page = "https://example.com/vi/workflows/rag-design/";

describe("structured data", () => {
  it("cannot be closed by text from the content", () => {
    const text = serializeStructuredData({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });

  it("repeats what the workflow page shows and claims nothing else", () => {
    const workflow = workflows.find(({ id }) => id === "rag-design");
    if (!workflow) throw new Error("Missing fixture");
    expect(workflowResource(page, workflow, "Trung cấp")).toEqual({
      "@context": "https://schema.org", "@type": "LearningResource", name: workflow.title, description: workflow.summary,
      url: page, inLanguage: "vi", timeRequired: "PT90M", educationalLevel: "Trung cấp", isAccessibleForFree: true
    });
  });

  it("says which language the page has and links inside it", () => {
    const collection = collections[0];
    if (!collection) throw new Error("Missing fixture");
    const data = collectionPage("https://example.com/en/collections/x/", collection, workflows.slice(0, 1), false, "en");
    expect(data.inLanguage).toBe("en");
    expect(data.mainEntity.itemListElement[0]?.url).toBe(`https://example.com/en/workflows/${workflows[0]?.id}/`);
  });

  it("numbers a trail with absolute addresses of the same site", () => {
    expect(breadcrumbs(page, [{ name: "A", path: "/" }, { name: "B", path: "/vi/workflows/rag-design/" }]).itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "A", item: "https://example.com/" },
      { "@type": "ListItem", position: 2, name: "B", item: page }
    ]);
  });

  it("says that only a learning path has an order", () => {
    const collection = collections[0];
    if (!collection) throw new Error("Missing fixture");
    const order = (ordered: boolean) => collectionPage(page, collection, workflows.slice(0, 2), ordered).mainEntity.itemListOrder;
    expect(order(true)).toMatch(/ItemListOrderAscending$/);
    expect(order(false)).toMatch(/ItemListUnordered$/);
  });
});

describe("related collections", () => {
  const collection = (id: string, workflowIds: string[]) => ({ id, title: id, summary: id, aliases: [], workflowIds });
  it("prefers the largest overlap and leaves out unrelated ones", () => {
    const list = [collection("a", ["x", "y"]), collection("b", ["y"]), collection("c", ["x", "y"]), collection("d", ["z"])];
    expect(relatedCollections(list, "a").map(({ id }) => id)).toEqual(["c", "b"]);
    expect(relatedCollections(list, "d")).toEqual([]);
  });
});
