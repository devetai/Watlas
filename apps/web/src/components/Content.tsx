import { type ReactNode, useState } from "react";
import type { CatalogEntry } from "../catalog";

type Blocks = CatalogEntry["content"][string];
const names = new Map([
  ["Tip", "Gợi ý"],
  ["Warning", "Lưu ý"],
  ["ExpectedOutput", "Kết quả kỳ vọng"],
  ["PromptBlock", "Prompt"],
]);

function Code({ value, lang }: { value: string; lang?: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Đã sao chép");
    } catch {
      setMessage("Không thể sao chép tự động. Hãy chọn và sao chép đoạn mã.");
    }
  }
  return (
    <div className="code-block">
      <div className="workspace-actions">
        <span>{lang}</span>
        <button type="button" className="button" onClick={copy}>Sao chép</button>
      </div>
      <output>{message}</output>
      <pre><code>{value}</code></pre>
    </div>
  );
}

// Normalized blocks are immutable for the lifetime of a step. No arbitrary JSX or HTML.
function render(block: Blocks[number], index: number): ReactNode {
  const children = block.children?.map(render);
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
    case "code": return <Code key={key} value={block.value ?? ""} lang={block.lang} />;
    case "list": return block.ordered ? <ol key={key}>{children}</ol> : <ul key={key}>{children}</ul>;
    case "listItem": return <li key={key}>{children}</li>;
    case "break": return <br key={key} />;
    case "thematicBreak": return <hr key={key} />;
    case "link": return <a key={key} href={block.url}>{children}</a>;
    case "component": {
      const title = names.get(block.name ?? "");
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

export function Content({ blocks }: { blocks: Blocks }) {
  return <div className="step-content">{blocks.map(render)}</div>;
}
