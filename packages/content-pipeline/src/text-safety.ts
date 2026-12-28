import { parseRestricted, type Block } from "./restricted";

// Guards around the restricted parser. They live here because restricted.ts is
// an exact copy of the companion repository's validator.

// Control, formatting (bidirectional overrides, zero-width, tag characters), private-use
// and blank characters, and variation selectors, which can carry any text unseen. A reviewer cannot see them, and a reader would copy
// them with a prompt or a command.
const hidden = /[\p{Cc}\p{Cf}\p{Co}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;

/** Reject hidden characters in every string of parsed content. */
export function rejectHiddenText(value: unknown): void {
  if (typeof value === "string") {
    const found = hidden.exec(value.replace(/[\n\r\t]/g, ""));
    if (found) throw new Error(`Hidden character U+${found[0].codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}`);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) { rejectHiddenText(key); rejectHiddenText(item); }
  }
}

// The parser needs minutes for a legal-size file made of nested openings, and its
// own depth limit applies only afterwards. Real content has nothing like these.
const nesting = /[*_]{65}|\{{17}|^[-+*>\d.) \t]{100}/m;

// The parser does not know this common syntax and would show its characters as text.
const unsupported = (line: string): string => /^\|?\s*:?-+:?\s*\|[\s|:-]*$/.test(line) ? "table" : /~~\S/.test(line) ? "strikethrough" : "";
function rejectUnreadSyntax(blocks: Block[]): void {
  for (const block of blocks) {
    const [first] = block.type === "listItem" ? block.children?.[0]?.children ?? [] : [];
    const found = first?.type === "text" && /^\[[ xX]\]\s/.test(first.value ?? "") ? "task list"
      : block.type === "text" ? (block.value ?? "").split("\n").map(line => unsupported(line.trim())).find(Boolean) : "";
    if (found) throw new Error(`Unsupported syntax ${found}`);
    rejectUnreadSyntax(block.children ?? []);
  }
}

/** Parse one step file: hidden text is checked in the source and again after decoding entities. */
export function parseStep(source: string): Block[] {
  rejectHiddenText(source);
  if (nesting.test(source)) throw new Error("Nesting resource limit");
  const blocks = parseRestricted(source);
  rejectHiddenText(blocks);
  rejectUnreadSyntax(blocks);
  return blocks;
}
