import { type ReactNode, useState } from "react";
import type { CatalogEntry } from "../catalog";
import type { Locale } from "../i18n/locale";
import { workspaceTexts } from "../i18n/workspace";

type Blocks = CatalogEntry["content"][string];

function Code({ value, lang, locale }: { value: string; lang?: string; locale: Locale }) {
  const text = workspaceTexts[locale];
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(text.copied);
    } catch {
      setMessage(text.copyFailed);
    }
  }
  return (
    <div className="code-block">
      <div className="workspace-actions">
        <span>{lang}</span>
        <button type="button" className="button" onClick={copy}>{text.copy}</button>
      </div>
      <output>{message}</output>
      <pre><code>{value}</code></pre>
    </div>
  );
}

// Normalized blocks are immutable for the lifetime of a step. No arbitrary JSX or HTML.
function render(locale: Locale, block: Blocks[number], index: number): ReactNode {
  const children = block.children?.map((child, position) => render(locale, child, position));
  const key = `${block.type}-${index}`;
  switch (block.type) {
    case "text": return block.value;
    case "heading": return (block.depth ?? 2) <= 2
      ? <h3 key={key}>{children}</h3>
      : <h4 key={key}>{children}</h4>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "strong": return <strong key={key}>{children}</strong>;
    case "emphasis": return <em key={key}>{children}</em>;
    case "inlineCode": return <code key={key}>{block.value}</code>;
    case "code": return <Code key={key} value={block.value ?? ""} lang={block.lang} locale={locale} />;
    case "list": return block.ordered ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>;
    case "listItem": return <li key={key}>{children}</li>;
    case "break": return <br key={key} />;
    case "thematicBreak": return <hr key={key} />;
    case "link": return <a key={key} href={block.url}>{children}</a>;
    case "component": {
      const names = workspaceTexts[locale].blocks;
      const title = Object.hasOwn(names, block.name ?? "") && names[block.name ?? ""];
      return title ? (
        <div role="note" key={key} data-kind={block.name}>
          <strong>{block.title || title}</strong>
          {children}
        </div>
      ) : null;
    }
    default: return null;
  }
}

export function Content({ blocks, locale }: { blocks: Blocks; locale: Locale }) {
  return <div className="step-content">{blocks.map((block, index) => render(locale, block, index))}</div>;
}
