import { type Collection, type DiscoveryWorkflow, taxonomyFor } from "@watlas/search";
import { progressSummary, start } from "@watlas/workflow-core";
import type { Route } from "@watlas/design-system/cartography/graph";
import { Facts } from "@watlas/design-system/components/facts";
import { readCatalog, readDiscovery } from "../../catalog";
import { type Locale, SOURCE_LOCALE, formatMinutes } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";

// What the sections of the home page need to know about the library. Runs in the build only: an island must not import this file.

const definitions = new Map(readCatalog(SOURCE_LOCALE).map(workflow => [workflow.id, workflow]));

/** Shape of a workflow. It is the same in every language. */
export function definitionOf(id: string) {
  const definition = definitions.get(id);
  if (!definition) throw new Error(`Unknown workflow: ${id}`);
  return definition;
}
export const routeOf = (id: string): Route => ({ id, field: definitionOf(id).domain, graph: definitionOf(id) });
/** Fewest and most steps, by the way that is chosen. */
export const stepsOf = (id: string) => progressSummary(definitionOf(id), start(definitionOf(id))).range;

export const domainName = (locale: Locale, id: string) => taxonomyFor(locale).domains.find(domain => domain.id === id)?.label ?? id;
export const difficultyName = (locale: Locale, id: string) => taxonomyFor(locale).difficulties.find(difficulty => difficulty.id === id)?.label ?? id;

export function WorkflowFacts({ locale, workflow, field = true }: { locale: Locale; workflow: DiscoveryWorkflow; field?: boolean }) {
  return (
    <Facts field={field ? { id: workflow.domain, name: domainName(locale, workflow.domain) } : undefined}>
      {pageTexts[locale].home.steps(...stepsOf(workflow.id))}
      {formatMinutes(locale, workflow.estimatedMinutes)}
      {difficultyName(locale, workflow.difficulty)}
    </Facts>
  );
}

/** The workflows of a collection one after another: how large it is, not how long a day is. */
export function totalTime(locale: Locale, { workflowIds }: Collection) {
  const { workflows } = readDiscovery(locale);
  const total = workflowIds.reduce((sum, id) => sum + (workflows.find(workflow => workflow.id === id)?.estimatedMinutes ?? 0), 0);
  return total < 60 ? formatMinutes(locale, total) : pageTexts[locale].home.hours(Math.floor(total / 60), total % 60);
}

export function CollectionFacts({ locale, collection }: { locale: Locale; collection: Collection }) {
  return (
    <Facts>
      {pageTexts[locale].collections.size(collection.workflowIds.length)}
      {totalTime(locale, collection)}
    </Facts>
  );
}

/** Topics of a field with the number of workflows their filter shows, the largest first. */
export function topicsOf(locale: Locale, domain: string) {
  const { workflows } = readDiscovery(locale);
  return taxonomyFor(locale).topics.filter(topic => topic.domain === domain).map(topic => ({
    ...topic,
    count: workflows.filter(workflow => workflow.domain === domain && (workflow.topic === topic.id || workflow.secondaryTopics.includes(topic.id))).length,
  })).filter(({ count }) => count > 0).sort((a, b) => b.count - a.count);
}

/** The field of most workflows in a collection. */
export function fieldOf(collection: Collection) {
  const fields = collection.workflowIds.map(id => definitionOf(id).domain);
  const size = (field: string) => fields.filter(other => other === field).length;
  return (["ai", "development", "content-creation"] as const).toSorted((a, b) => size(b) - size(a))[0] ?? "ai";
}
