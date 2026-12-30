/** Sessions for tests, made only by the engine. */
import type { Workflow } from "@watlas/contracts";
import { nodeOf, type Session, start, transition } from "@watlas/workflow-core";

export function finishStep(w: Workflow, session: Session): Session {
  let s = session;
  const node = nodeOf(w, s.activeNodeId);
  for (const item of node.checklist ?? []) {
    if (item.required) s = transition(w, s, { type: "toggle", nodeId: node.id, itemId: item.id, checked: true });
  }
  if (node.type === "checkpoint") s = transition(w, s, { type: "confirm", nodeId: node.id, checked: true });
  return transition(w, s, { type: "complete", nodeId: node.id });
}

export const choose = (w: Workflow, s: Session, k: number): Session =>
  transition(w, s, { type: "choose", nodeId: s.activeNodeId, optionId: nodeOf(w, s.activeNodeId).options?.[k]?.id ?? "" });

/** Every session a reader can reach by going forward: one for each step on each way. */
export function everySession(w: Workflow, limit = 5000): Session[] {
  const out: Session[] = [];
  const queue = [start(w)];
  for (const s of queue) {
    out.push(s);
    if (out.length >= limit) break;
    if (s.status === "completed") continue;
    const options = nodeOf(w, s.activeNodeId).options;
    if (options) for (const k of options.keys()) queue.push(choose(w, s, k));
    else queue.push(finishStep(w, s));
  }
  return out;
}

/** Follows one way. `picks`: which option at each choice, the first when missing. */
export function follow(w: Workflow, steps: number, picks: number[] = []): Session | null {
  if (!steps) return null;
  let s = start(w);
  let choice = 0;
  for (let i = 1; i < steps && s.status !== "completed"; i++) {
    const count = nodeOf(w, s.activeNodeId).options?.length;
    s = count ? choose(w, s, (picks[choice++] ?? 0) % count) : finishStep(w, s);
  }
  return s;
}
