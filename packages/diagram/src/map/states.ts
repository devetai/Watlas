/** The state of a session in the words of the drawings. A page passes it to any drawing of the design system: strip, wide route, large route. */
import type { Workflow } from "@watlas/contracts";
import type { LineState, RouteStates, StepState } from "@watlas/design-system/cartography/graph";
import type { Session } from "@watlas/workflow-core";
import { graphState, type State } from "../state";

const STEP: Record<State, StepState> = { available: "open", active: "active", completed: "done", inactive: "skipped" };

export function routeStates(workflow: Workflow, session: Session | null): RouteStates & Required<Pick<RouteStates, "steps" | "lines">> {
  const { stateOf, visibleEdges } = graphState(workflow, session);
  const lineOf = ({ id, source, target, option }: Workflow["edges"][number]): LineState => {
    const [from, to] = [stateOf(source), stateOf(target)];
    // The first piece of a branch that was not chosen: the choice can still be changed there.
    if (!visibleEdges.has(id)) return from === "completed" && option ? "alternative" : "unavailable";
    if (from === "completed" && (to === "completed" || to === "active")) return "done";
    if (session ? from === "active" : source === workflow.entryNode) return "next";
    return "ahead";
  };
  return {
    steps: Object.fromEntries(workflow.nodes.map(node => [node.id, STEP[stateOf(node.id)]])),
    lines: Object.fromEntries(workflow.edges.map(edge => [edge.id, lineOf(edge)])),
    begin: !session,
  };
}
