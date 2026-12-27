import type { Workflow } from "@watlas/contracts";
import type { CatalogEntry } from "../catalog";

// Astro writes island props into an HTML attribute: it wraps every value and
// turns each quotation mark into six bytes, which made a workflow page mostly
// punctuation. One compact string carries the same data in under half the size.
type Content = CatalogEntry["content"];
type Block = Content[string][number];
type Packed = string | [number, string | Packed[] | 0, Omit<Block, "type" | "value" | "children">?];

const types = ["paragraph", "strong", "emphasis", "inlineCode", "code", "list", "listItem", "heading", "component", "link", "break", "thematicBreak", "text"];

function packBlock({ type, value, children, ...extra }: Block): Packed {
  const index = types.indexOf(type);
  if (index < 0 || (value !== undefined && children)) throw new Error(`Cannot pack block ${type}`);
  if (type === "text" && value !== undefined && !Object.keys(extra).length) return value;
  const body = value ?? children?.map(packBlock) ?? 0;
  return Object.keys(extra).length ? [index, body, extra] : [index, body];
}

function unpackBlock(packed: Packed): Block {
  if (typeof packed === "string") return { type: "text", value: packed };
  const [index, body, extra] = packed;
  return { type: types[index] ?? "", ...(typeof body === "string" ? { value: body } : body ? { children: body.map(unpackBlock) } : {}), ...extra };
}

// Quotation marks and backticks change places, so JSON needs no escaping in the
// attribute. The swap is its own inverse.
const swapQuotes = (text: string) => text.replace(/["`]/g, mark => mark === '"' ? "`" : '"');

export function packWorkspace(workflow: Workflow, content: Content): string {
  return swapQuotes(JSON.stringify([workflow, Object.fromEntries(Object.entries(content).map(([id, blocks]) => [id, blocks.map(packBlock)]))]));
}

export function unpackWorkspace(data: string): { workflow: Workflow; content: Content } {
  const [workflow, content] = JSON.parse(swapQuotes(data)) as [Workflow, Record<string, Packed[]>];
  return { workflow, content: Object.fromEntries(Object.entries(content).map(([id, blocks]) => [id, blocks.map(unpackBlock)])) };
}
