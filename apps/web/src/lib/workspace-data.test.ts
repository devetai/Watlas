import { expect, it } from "vitest";
import { readEntries } from "../catalog";
import { packWorkspace, unpackWorkspace } from "./workspace-data";

const entries = readEntries();
it.each(entries.map(entry => [entry.definition.id, entry] as const))("%s: page data is lossless", (_id, { definition, content }) => {
  expect(unpackWorkspace(packWorkspace(definition, content))).toEqual({ workflow: definition, content });
});

it("keeps quotation marks, backticks, markup and every block field", () => {
  const [{ definition }] = entries;
  const content = { step: [
    { type: "heading", depth: 3, children: [{ type: "text", value: "\"a\" `b` 'c' \\ <d> & {e}\n" }] },
    { type: "code", lang: "bash", value: "echo \"`date`\"" }, { type: "code", value: "" }, { type: "text", value: "" },
    { type: "list", ordered: true, children: [{ type: "listItem", children: [] }] }, { type: "break" },
    { type: "component", name: "PromptBlock", title: "Mẫu `x`", children: [{ type: "link", url: "https://example.org/?a=\"", children: [{ type: "text", value: "x" }] }] },
  ] };
  const data = packWorkspace(definition, content);
  expect(unpackWorkspace(data).content).toEqual(content);
  expect(() => packWorkspace(definition, { step: [{ type: "unknown" }] })).toThrow(/Cannot pack/);
});
