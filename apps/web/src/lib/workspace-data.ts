import type { Workflow } from "@watlas/contracts";
import type { CatalogEntry } from "../catalog";

// Astro writes island props into an HTML attribute: it wraps every value and
// turns each quotation mark into six bytes, which made a workflow page mostly
// punctuation. One compact string carries the same data in under half the size.
type Content = CatalogEntry["content"];
type Block = Content[string][number];
type Extra = Omit<Block, "type" | "value" | "children">;
type Packed = string | [number, string | Packed[] | 0, (Extra | string | number | boolean)?];

const types = ["paragraph", "strong", "emphasis", "inlineCode", "code", "list", "listItem", "heading", "component", "link", "break", "thematicBreak", "text"];
// A block of these types with a value has no children, so for all others a string in place of the children is their only text.
const valued = new Set(["inlineCode", "code", "text"]);
// The one property that nearly every block of its type has stands without its name.
const usual: Partial<Record<string, keyof Extra>> = { heading: "depth", code: "lang", link: "url", list: "ordered", component: "name" };

function packBlock({ type, value, children, ...extra }: Block): Packed {
  const index = types.indexOf(type);
  if (index < 0 || (value !== undefined && (children || !valued.has(type)))) throw new Error(`Cannot pack block ${type}`);
  if (type === "text" && value !== undefined && !Object.keys(extra).length) return value;
  const packed = children?.map(packBlock);
  const [only] = packed ?? [];
  const body = value ?? (packed?.length === 1 && typeof only === "string" && !valued.has(type) ? only : packed) ?? 0;
  const [name, second] = Object.keys(extra);
  if (!name) return [index, body];
  const alone = second === undefined && name === usual[type] ? extra[name] : undefined;
  return [index, body, alone ?? extra];
}

function unpackBlock(packed: Packed): Block {
  if (typeof packed === "string") return { type: "text", value: packed };
  const [index, body, rest] = packed;
  const type = types[index] ?? "";
  const extra = rest === undefined || typeof rest === "object" ? rest : { [usual[type] ?? ""]: rest };
  const inner = typeof body !== "string" ? body && { children: body.map(unpackBlock) }
    : valued.has(type) ? { value: body } : { children: [{ type: "text", value: body }] };
  return { type, ...(inner || {}), ...extra };
}

// Quotation marks and backticks change places, so JSON needs no escaping in the
// attribute. The swap is its own inverse.
const swapQuotes = (text: string) => text.replace(/["`]/g, mark => mark === '"' ? "`" : '"');

// The definition without its key names: a node is [id, type, label, items?, file?], an item [id, label, 0 if optional], an edge
// [source, target, option or 0, id?] with node positions. What follows from the rest is left out:
// a file named after its node, and an edge named after its place. Words for the search are not needed in the workspace.
const kinds = ["start", "end", "action", "checkpoint", "decision"] as const;
const fileOf = (id: string) => `${id}.mdx`;
const edgeAt = (index: number) => `edge-${index + 1}`;
type PackedItem = [string, string, 0?];
type PackedNode = [string, number, string, (PackedItem[] | 0)?, string?];
type PackedEdge = [number, number, (string | 0)?, string?];
type PackedWorkflow = [Omit<Workflow, "nodes" | "edges" | "aliases">, PackedNode[], PackedEdge[]];

function packDefinition({ nodes, edges, aliases: _forSearch, ...header }: Workflow): PackedWorkflow {
  const position = new Map(nodes.map(({ id }, index) => [id, index]));
  const at = (id: string) => position.get(id) ?? -1;
  return [header, nodes.map((node): PackedNode => {
    const items = node.options?.map(({ id, label }): PackedItem => [id, label])
      ?? node.checklist?.map(({ id, label, required }): PackedItem => required ? [id, label] : [id, label, 0]);
    const file = node.contentFile !== undefined && node.contentFile !== fileOf(node.id) ? node.contentFile : undefined;
    const packed: PackedNode = [node.id, kinds.indexOf(node.type), node.label];
    if (items || file) packed.push(items ?? 0);
    if (file) packed.push(file);
    return packed;
  }), edges.map(({ id, source, target, option }, index): PackedEdge =>
    id !== edgeAt(index) ? [at(source), at(target), option ?? 0, id] : option === undefined ? [at(source), at(target)] : [at(source), at(target), option])];
}

function unpackDefinition([header, nodes, edges]: PackedWorkflow): Workflow {
  return {
    ...header, aliases: [],
    nodes: nodes.map(([id, kind, label, items, file]) => {
      const type = kinds[kind];
      return {
        id, type, label,
        ...(type !== "start" && type !== "end" && { contentFile: file ?? fileOf(id) }),
        ...(items && (type === "decision"
          ? { options: items.map(([id, label]) => ({ id, label })) }
          : { checklist: items.map(([id, label, optional]) => ({ id, label, required: optional !== 0 })) })),
      } as Workflow["nodes"][number];
    }),
    edges: edges.map(([source, target, option, id], index) => ({
      id: id ?? edgeAt(index), source: nodes[source]?.[0] ?? "", target: nodes[target]?.[0] ?? "", ...(option && { option }),
    })),
  };
}

export function packWorkspace(workflow: Workflow, content: Content): string {
  return swapQuotes(JSON.stringify([packDefinition(workflow), Object.fromEntries(Object.entries(content).map(([id, blocks]) => [id, blocks.map(packBlock)]))]));
}

export function unpackWorkspace(data: string): { workflow: Workflow; content: Content } {
  const [workflow, content] = JSON.parse(swapQuotes(data)) as [PackedWorkflow, Record<string, Packed[]>];
  return { workflow: unpackDefinition(workflow), content: Object.fromEntries(Object.entries(content).map(([id, blocks]) => [id, blocks.map(unpackBlock)])) };
}
