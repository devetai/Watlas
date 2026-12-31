import type { APIContext } from "astro";
import { packExecution, projectExecution, type ExecutionWorkflow, type StepNames } from "@watlas/workflow-core";
import { publishedLocales, readCatalog } from "../../../../catalog";
import { jsonResponse } from "../../../../lib/static-data";

export const prerender = true;
export function getStaticPaths() {
  const libraries = publishedLocales().map(locale => [locale, new Map(readCatalog(locale).map(workflow => [workflow.id, workflow]))] as const);
  return readCatalog().map(workflow => ({
    params: { id: workflow.id },
    props: {
      execution: projectExecution(workflow),
      // By the ID of a step: a translation keeps the graph, not necessarily the order of its file.
      names: Object.fromEntries(libraries.flatMap(([locale, library]) => {
        const own = new Map(library.get(workflow.id)?.nodes.map(node => [node.id, node.label]));
        return own.size ? [[locale, workflow.nodes.map(node => own.get(node.id) ?? node.label)]] : [];
      })),
    },
  }));
}
export const GET = ({ props }: APIContext<{ execution: ExecutionWorkflow; names: StepNames }>) => jsonResponse(JSON.stringify({ ...packExecution(props.execution), names: props.names }));
