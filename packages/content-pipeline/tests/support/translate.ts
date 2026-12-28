import type { Workflow } from "@watlas/contracts";

type Page = { id: string; title: string; summary: string; aliases: string[]; sections?: { title: string; paragraphs: string[] }[] };

/** Not a translation: the Vietnamese words without accents, in the files a translation needs. Only for tests. */
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");

/** The published files with a complete English version of these workflows, and of the pages that lead only to them. */
export function translate(source: ReadonlyMap<string, string>, ids: readonly string[], pages: { collections: readonly string[]; guides: readonly string[] }) {
  const files = new Map([...source].filter(([file]) => !file.includes("/en/") && file !== "discovery.en.json"));
  const discovery = JSON.parse(files.get("discovery.json") ?? "") as { workflows: Record<string, { prerequisites: string[]; outputs: string[] }>; collections: Page[]; guides: Page[] };
  for (const id of ids) {
    const workflow = JSON.parse(files.get(`${id}/workflow.json`) ?? "") as Workflow;
    const labels = (items: readonly { id: string; label: string }[]) => Object.fromEntries(items.map(item => [item.id, plain(item.label)]));
    files.set(`${id}/en/text.json`, JSON.stringify({
      title: plain(workflow.title), summary: plain(workflow.summary), aliases: workflow.aliases.map(plain),
      prerequisites: discovery.workflows[id]?.prerequisites.map(plain), outputs: discovery.workflows[id]?.outputs.map(plain),
      nodes: Object.fromEntries(workflow.nodes.map(node => [node.id, { label: plain(node.label),
        ...(node.options && { options: labels(node.options) }), ...(node.checklist && { checklist: labels(node.checklist) }) }])),
    }));
    for (const [file, text] of source) if (file.startsWith(`${id}/vi/`)) {
      files.set(file.replace("/vi/", "/en/"), plain(text).replace(/^## Loi thuong gap$/m, "## Common mistakes").replace(/^## Tham khao$/m, "## References"));
    }
  }
  const translated = (all: Page[], chosen: readonly string[]) => Object.fromEntries(all.filter(({ id }) => chosen.includes(id)).map(({ id, title, summary, aliases, sections }) =>
    [id, { title: plain(title), summary: plain(summary), aliases: aliases.map(plain), ...(sections && { sections: sections.map(part => ({ title: plain(part.title), paragraphs: part.paragraphs.map(plain) })) }) }]));
  files.set("discovery.en.json", JSON.stringify({ collections: translated(discovery.collections, pages.collections), guides: translated(discovery.guides, pages.guides) }));
  return files;
}
