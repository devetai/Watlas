import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";

export type Block = {
  type: string;
  value?: string;
  depth?: number;
  ordered?: boolean;
  lang?: string;
  url?: string;
  name?: string;
  title?: string;
  children?: Block[];
};

type Ast = Omit<Block, "children" | "name"> & {
  name?: string | null;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: Ast[];
};

const markdown = new Set([
  "root", "heading", "paragraph", "text", "strong", "emphasis", "inlineCode",
  "code", "list", "listItem", "break", "thematicBreak", "link",
]);
const components = new Set(["Tip", "Warning", "ExpectedOutput", "PromptBlock"]);
const parser = unified().use(remarkParse).use(remarkMdx);

function safeLink(url: string): string {
  if (/[\s\\\p{Cc}]/u.test(url)) throw new Error("Unsafe link");
  if (url.startsWith("#") || /^\/(?!\/)/.test(url)) return url;
  if (!/^https?:\/\/[^/]/i.test(url)) throw new Error("Unsafe link protocol");
  const parsed = new URL(url);
  if (parsed.username || parsed.password) throw new Error("Link contains credentials");
  return parsed.href;
}

export function parseRestricted(source: string): Block[] {
  if (!source.trim() || Buffer.byteLength(source) > 50_000) {
    throw new Error("Empty or oversized content");
  }
  let remaining = 3000;
  function walk(node: Ast, depth: number): Block {
    if (depth > 40 || --remaining < 0) throw new Error("AST resource limit");
    const children = () => (node.children ?? []).map(child => walk(child, depth + 1));
    if (node.type === "mdxJsxFlowElement") {
      if (!node.name || !components.has(node.name)) throw new Error("Unknown component");
      const attrs = node.attributes ?? [];
      const block: Block = { type: "component", name: node.name };
      if (attrs.length) {
        const [attr] = attrs;
        if (attrs.length !== 1 || attr?.type !== "mdxJsxAttribute" ||
            attr.name !== "title" || typeof attr.value !== "string") {
          throw new Error("Only a literal title attribute is allowed");
        }
        block.title = attr.value;
      }
      block.children = children();
      return block;
    }
    if (!markdown.has(node.type)) throw new Error(`Unsupported syntax ${node.type}`);
    const block: Block = { type: node.type };
    if (typeof node.value === "string") block.value = node.value;
    if (node.depth) block.depth = node.depth;
    if (node.ordered) block.ordered = true;
    if (node.lang && /^[a-z0-9_+-]{1,32}$/i.test(node.lang)) block.lang = node.lang;
    if (node.type === "link") block.url = safeLink(node.url ?? "");
    if (node.children) block.children = children();
    return block;
  }
  return walk(parser.parse(source) as unknown as Ast, 0).children ?? [];
}
