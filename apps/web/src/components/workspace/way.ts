import { outgoing, selectedPath, type Workflow } from "@watlas/workflow-core";

/**
 * The way on which a step stands: the chosen one, or for a step beside it the first way that leads there. It ends at a choice that is still open.
 * Only for reading: Previous, Next and the number of the step. Progress never comes from here.
 */
export function wayThrough(workflow: Workflow, decisions: Record<string, string>, id: string): string[] {
  const chosen = selectedPath(workflow, decisions);
  if (chosen.includes(id)) return chosen;
  const dead = new Set<string>();
  const find = (at: string): Record<string, string> | null => {
    if (at === id) return {};
    if (dead.has(at)) return null;
    for (const { target, option } of outgoing(workflow, at)) {
      const rest = find(target);
      if (rest) return option === undefined ? rest : { ...rest, [at]: option };
    }
    dead.add(at);
    return null;
  };
  const beside = find(workflow.entryNode);
  return beside ? selectedPath(workflow, { ...decisions, ...beside }) : [];
}
