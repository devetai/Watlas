import type { FieldId } from "../primitives/sign";

/** What a drawing needs to know about a workflow. A `Workflow` of @watlas/contracts fits, but this package does not know that package. */
export type StepKind = "start" | "action" | "decision" | "checkpoint" | "end";

export type GraphNode = { id: string; type: StepKind };

export type GraphEdge = { id: string; source: string; target: string; option?: string };

export type Graph = {
  entryNode: string;
  nodes: readonly GraphNode[];
  /** Branches stand in the order of their edges. */
  edges: readonly GraphEdge[];
};

export type Field = FieldId;

/** One workflow in a drawing of several. */
export type Route = { id: string; field: Field; graph: Graph };

/** open: can be reached. active: the reader is here. done: finished. skipped: cannot be reached with the choices made. */
export type StepState = "open" | "active" | "done" | "skipped";

/**
 * done: walked. next: leaves the step where the reader is. ahead: can still be reached.
 * alternative: first piece of a branch not chosen. unavailable: what lies behind it.
 */
export type LineState = "done" | "next" | "ahead" | "alternative" | "unavailable";

/** State of steps and lines by ID. The caller reads it from the engine; what is missing counts as open and ahead. */
export type RouteStates = {
  steps?: Readonly<Record<string, StepState>>;
  lines?: Readonly<Record<string, LineState>>;
  /** Before a session: a ring marks the step where the reader begins. */
  begin?: boolean;
};
