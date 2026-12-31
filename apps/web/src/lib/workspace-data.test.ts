import { expect, it } from "vitest";
import { readEntries } from "../catalog";
import { packWorkspace, unpackWorkspace } from "./workspace-data";

const entries = readEntries();
it.each(entries.map(entry => [entry.definition.id, entry] as const))("%s: page data is lossless, but for the words of the search", (_id, { definition, content }) => {
  expect(unpackWorkspace(packWorkspace(definition, content))).toEqual({ workflow: { ...definition, aliases: [] }, content });
});

it("keeps quotation marks, backticks, markup and every block field", () => {
  const [{ definition }] = entries;
  const content = { step: [
    { type: "heading", depth: 3, children: [{ type: "text", value: "\"a\" `b` 'c' \\ <d> & {e}\n" }] },
    { type: "code", lang: "bash", value: "echo \"`date`\"" }, { type: "code", value: "" }, { type: "text", value: "" },
    { type: "list", ordered: true, children: [{ type: "listItem", children: [] }] }, { type: "break" },
    { type: "paragraph", children: [{ type: "text", value: "" }] }, { type: "listItem", children: [{ type: "inlineCode", value: "x" }] }, { type: "heading", depth: 2, children: [] },
    { type: "list", ordered: false, children: [] }, { type: "component", name: "Tip", children: [{ type: "text", value: "y" }] },
    { type: "component", name: "PromptBlock", title: "Mẫu `x`", children: [{ type: "link", url: "https://example.org/?a=\"", children: [{ type: "text", value: "x" }] }] },
  ] };
  const data = packWorkspace(definition, content);
  expect(unpackWorkspace(data).content).toEqual(content);
  expect(() => packWorkspace(definition, { step: [{ type: "unknown" }] })).toThrow(/Cannot pack/);
  expect(() => packWorkspace(definition, { step: [{ type: "paragraph", value: "x" }] })).toThrow(/Cannot pack/);
});

it("keeps an optional item, an empty checklist, and files and edges with names of their own", () => {
  const [{ definition }] = entries;
  const nodes = definition.nodes.map((node, index) => node.type !== "action" ? node : index % 2
    ? { ...node, contentFile: "elsewhere.mdx", checklist: [] }
    : { ...node, checklist: [{ id: "extra", label: "Thêm `x`", required: false }] });
  const edges = definition.edges.map((edge, index) => index % 2 ? edge : { ...edge, id: `own-${index}` });
  const changed = { ...definition, aliases: [], nodes, edges };
  expect(unpackWorkspace(packWorkspace(changed, {})).workflow).toEqual(changed);
});
