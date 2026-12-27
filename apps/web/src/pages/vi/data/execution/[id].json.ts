import type { APIContext } from "astro";
import { packExecution, projectExecution, type ExecutionWorkflow } from "@watlas/workflow-core";
import { readCatalog } from "../../../../catalog";
import { jsonResponse } from "../../../../lib/static-data";

export const prerender = true;
export function getStaticPaths() {
  return readCatalog().map(workflow => ({ params: { id: workflow.id }, props: { execution: projectExecution(workflow) } }));
}
export const GET = ({ props }: APIContext<{ execution: ExecutionWorkflow }>) => jsonResponse(JSON.stringify(packExecution(props.execution)));
