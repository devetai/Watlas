/** The real search over the real documents: same options, same words, same order as the site. The index is built on first use, as the site loads it on focus. */
import MiniSearch from "minisearch";
import { searchIndexOptionsFor, tidyQuery } from "../../../../packages/search/src/engine";
import type { DiscoveryDocument } from "@watlas/search";
import { documents, type Locale } from "./data";

const made = new Map<Locale, { index: MiniSearch<DiscoveryDocument>; docs: DiscoveryDocument[] }>();
/** Workflows, collections and guides that match, best first. */
export function find(l: Locale, text: string): DiscoveryDocument[] {
  const q = tidyQuery(text); if (!q) return [];
  let m = made.get(l);
  if (!m) { const docs = documents(l), index = new MiniSearch<DiscoveryDocument>(searchIndexOptionsFor(l)); index.addAll(docs); m = { index, docs }; made.set(l, m); }
  const byId = new Map(m.docs.map(d => [d.id, d]));
  return m.index.search(q).flatMap(({ id }) => byId.get(String(id)) ?? []);
}
/** Address inside the mockup of a found document. */
export const pathOf = (d: DiscoveryDocument) => `${d.kind}s/${d.slug}`;
