import type { ExploreWorkflow } from "@watlas/search";
import { progressSummary } from "@watlas/workflow-core";
import type { StepKind } from "@watlas/design-system/cartography/graph";
import type { Locale } from "../../i18n/locale";
import { dataClient } from "../../lib/data-client";
import { readProgress } from "../../lib/progress";
import { readRecent, sortByRecent } from "../../lib/recent";

/** How far the reader is in it. */
type Place = { kind: StepKind; completed: number; range: [number, number] };
export type LatestWorkflow = { workflow: ExploreWorkflow; others: number; place: Place | null };

/** The count is worth a short wait, so that the page moves once. It is not worth more. */
const patience = 1500;

/** Null when the browser cannot say it now; the workflow page explains a damaged or outdated session itself. */
async function placeIn(id: string, locale: Locale): Promise<Place | null> {
  const graph = await dataClient(locale).execution(id);
  const { session } = readProgress(graph, localStorage, locale);
  if (!session) return null;
  const { completed, range } = progressSummary(graph, session);
  return { kind: graph.nodes.find(node => node.id === session.activeNodeId)?.type ?? "action", completed, range };
}

/** The workflow of the last visit. "any": there is something to go on with, but not in this language. Loaded only for readers with progress. */
export async function findLatest(locale: Locale, unfinished: string[], untranslated: readonly string[]): Promise<LatestWorkflow | "any" | null> {
  const ids = sortByRecent(unfinished, id => id, readRecent(localStorage));
  const { workflows } = await dataClient(locale).catalog();
  // Progress for a workflow the library no longer has leads nowhere.
  const known = ids.flatMap(id => workflows.filter(workflow => workflow.id === id));
  const elsewhere = ids.filter(id => untranslated.includes(id)).length;
  const [workflow] = known;
  // Only Vietnamese has every workflow. My workflows leads to the ones without a translation.
  if (!workflow) return elsewhere > 0 ? "any" : null;
  const place = await Promise.race([placeIn(workflow.id, locale).catch(() => null), new Promise<null>(resolve => setTimeout(resolve, patience, null))]);
  return { workflow, others: known.length + elsewhere - 1, place };
}
