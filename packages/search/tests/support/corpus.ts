import type { DiscoveryDocument, DiscoveryWorkflow } from "../../src/index";

// Synthetic growth corpus for tests and the isolated scale lab. Never published.
// Copying reviewed workflows verbatim repeats their text, which compresses far
// better than independently written entries and understates payloads. Titles,
// summaries and aliases are therefore drawn (deterministically) from the words
// of the reviewed corpus, keeping each template's lengths and facets.
export function createWordSource(text: readonly string[], seed = 20261226) {
  const words = text.flatMap(value => value.split(/\s+/)).filter(word => /^[\p{L}-]{2,14}$/u.test(word));
  if (words.length < 100) throw new Error("Word source is too small to be representative");
  let state = seed;
  const next = () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return words[Math.floor((state / 0x80000000) * words.length)];
  };
  return (template: string) => {
    const text = template.split(/\s+/).map(next).join(" ");
    return text[0].toLocaleUpperCase("vi") + text.slice(1);
  };
}

export type SyntheticText = { id: string; title: string; summary: string; aliases: string[] };
export function syntheticText(rewrite: (template: string) => string, index: number,
  template: { title: string; summary: string; aliases: readonly string[] }): SyntheticText {
  return {
    id: `lab-workflow-${index + 1}`, title: `${rewrite(template.title)} ${index + 1}`,
    summary: `${rewrite(template.summary)}.`, aliases: [...new Set(template.aliases.map(rewrite)), `labcase${index + 1}`],
  };
}

export function growDiscovery(real: { workflows: DiscoveryWorkflow[]; documents: DiscoveryDocument[] },
  text: readonly string[], count: number) {
  const rewrite = createWordSource(text);
  const templates = real.documents.filter(document => document.kind === "workflow");
  const workflows = real.workflows.slice(0, count);
  const documents = templates.slice(0, count);
  for (let i = workflows.length; i < count; i++) {
    const template = real.workflows[i % real.workflows.length];
    const next = syntheticText(rewrite, i, template);
    workflows.push({ ...template, ...next, relatedIds: i % 2 ? [workflows[i - 1].id] : [] });
    documents.push({ ...templates[i % templates.length], ...next, id: `workflow:${next.id}`, slug: next.id, href: `/vi/workflows/${next.id}/` });
  }
  return { workflows, documents: [...documents, ...real.documents.filter(document => document.kind !== "workflow")] };
}
