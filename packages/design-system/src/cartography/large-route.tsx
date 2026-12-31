/** The large map: the route across the page with every name. Every step is a button that opens it. It changes no progress. */
import type { ComponentPropsWithRef } from "react";
import { VisuallyHidden } from "../primitives/visually-hidden";
import { Across } from "./across";
import type { Field, Graph, RouteStates } from "./graph";
import { marked } from "./marks";
import { branchInto, read, stateOf } from "./route";
import { StepSign } from "./step-sign";
import "./large-route.css";

export type LargeRouteProps = Omit<ComponentPropsWithRef<"div">, "children" | "slot"> & {
  graph: Graph;
  field: Field;
  states?: RouteStates;
  /** Name of the list of steps. */
  label: string;
  /** Distance between two branches in rem. */
  slot?: number;
  /** By step. `here`: red words at the step where the reader is or begins. `said`: kind, state and branch for screen readers. */
  steps: Readonly<Record<string, { name: string; here?: string; said: string }>>;
  /** By the ID of the edge. `said`: where a branch without a step leads. */
  branches: Readonly<Record<string, { name: string; said: string }>>;
  /** The step in the panel. */
  view: string | null;
  onOpen(id: string): void;
};

export function LargeRoute({ graph, field, states = {}, label, slot = 7.75, steps, branches, view, onOpen, ...rest }: LargeRouteProps) {
  const reading = read(graph);
  return (
    <Across
      {...rest}
      className="wm-large"
      graph={graph}
      field={field}
      states={states}
      room="all"
      slot={slot}
      list={{ role: "list", "aria-label": label }}
      step={({ id, type }, place) => {
        const state = stateOf(states, id);
        const step = steps[id];
        const branch = branches[branchInto(graph, reading, id)?.id ?? ""];
        return (
          // biome-ignore lint/a11y/useSemanticElements: an li must be a child of the list, and here the columns lie between
          <div className="wm-stop" role="listitem" data-state={marked(state)} data-kind={type} {...place}>
            <button type="button" data-id={id} aria-current={state === "active" ? "step" : undefined} aria-pressed={view === id} onClick={() => onOpen(id)}>
              <StepSign kind={type} state={state} />
              {states.begin && id === graph.entryNode && <i className="wm-ring" />}
              {branch && (
                <em>
                  <span>{branch.name}</span>
                </em>
              )}
              <b>
                <span>{step?.name}</span>
              </b>
              {step?.here && <small>{step.here}</small>}
              <VisuallyHidden>, {step?.said}</VisuallyHidden>
            </button>
          </div>
        );
      }}
      pass={(pass, place) => {
        const branch = branches[graph.edges[pass.edge]?.id ?? ""];
        return (
          // biome-ignore lint/a11y/useSemanticElements: an li must be a child of the list, and here the columns lie between
          <div className="wm-stop" role="listitem" data-pass="" {...place}>
            <em>
              <span>{branch?.name}</span>
            </em>
            <VisuallyHidden>, {branch?.said}</VisuallyHidden>
          </div>
        );
      }}
    />
  );
}
