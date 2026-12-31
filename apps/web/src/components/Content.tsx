import { Callout, type CalloutKind } from "@watlas/design-system/primitives/callout";
import { Code } from "@watlas/design-system/primitives/code";
import { Prose } from "@watlas/design-system/primitives/prose";
import type { ReactNode } from "react";
import type { CatalogEntry } from "../catalog";
import type { Locale } from "../i18n/locale";
import { workspaceTexts } from "../i18n/workspace";
import "@watlas/design-system/foundations/font-mono.css";

type Blocks = CatalogEntry["content"][string];
type Component = "Tip" | "Warning" | "ExpectedOutput" | "PromptBlock";

const languages: Record<string, string> = {
  js: "JavaScript", javascript: "JavaScript", json: "JSON", python: "Python", bash: "Bash", sh: "Shell", sql: "SQL", csv: "CSV", yaml: "YAML", html: "HTML", css: "CSS",
  md: "Markdown", markdown: "Markdown", http: "HTTP", ini: "INI", dockerfile: "Dockerfile", promql: "PromQL", diff: "Diff",
};
// A prompt that is more than one piece of text stands in the box of a result, without a sign.
const kinds: Record<Component, CalloutKind> = { Tip: "tip", Warning: "warning", ExpectedOutput: "expected", PromptBlock: "expected" };

// Normalized blocks are immutable for the lifetime of a step. No arbitrary JSX or HTML.
function render(locale: Locale, block: Blocks[number], index: number): ReactNode {
  const text = workspaceTexts[locale];
  const children = block.children?.map((child, position) => render(locale, child, position));
  const key = `${block.type}-${index}`;
  const code = (value = "", title: string, kind?: "prompt") => (
    <Code key={key} value={value} title={title} kind={kind} labels={{ copy: text.copy, copied: text.copied, failed: text.copyFailed }} />
  );
  switch (block.type) {
    case "text": return block.value;
    case "heading": return (block.depth ?? 2) <= 2
      ? <h3 key={key}>{children}</h3>
      : <h4 key={key}>{children}</h4>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "strong": return <strong key={key}>{children}</strong>;
    case "emphasis": return <em key={key}>{children}</em>;
    case "inlineCode": return <code key={key}>{block.value}</code>;
    case "code": return code(block.value, block.lang && block.lang !== "text" ? languages[block.lang] ?? block.lang : text.plain);
    case "list": return block.ordered ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>;
    case "listItem": return <li key={key}>{children}</li>;
    case "break": return <br key={key} />;
    case "thematicBreak": return <hr key={key} />;
    case "link": return <a key={key} href={block.url}>{children}</a>;
    case "component": {
      if (!block.name || !Object.hasOwn(kinds, block.name)) return null;
      const name = block.name as Component;
      const title = block.title || text.blocks[name] || name;
      const [first, second] = block.children ?? [];
      if (name === "PromptBlock" && first?.type === "code" && !second) return code(first.value, title, "prompt");
      return <Callout key={key} kind={kinds[name]} title={title}>{children}</Callout>;
    }
    default: return null;
  }
}

export function Content({ blocks, locale }: { blocks: Blocks; locale: Locale }) {
  return <Prose>{blocks.map((block, index) => render(locale, block, index))}</Prose>;
}
