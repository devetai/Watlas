/**
 * The route across the page as a picture. `choice`: the question and its branches, or every step when nothing divides.
 * `here`: only the place of the reader. The picture has one name; the page says the rest in words.
 */
import type { ComponentPropsWithRef } from "react";
import { Across } from "./across";
import type { Field, Graph, RouteStates } from "./graph";
import { branchInto, read, stateOf } from "./route";
import { StepSign } from "./step-sign";
import "./wide-route.css";

export type WideRouteProps = Omit<ComponentPropsWithRef<"div">, "children" | "slot"> & {
  graph: Graph;
  field: Field;
  states?: RouteStates;
  /** Name of the picture. */
  label: string;
  /** Distance between two branches in rem. */
  slot?: number;
} & (
    | {
        names: "choice";
        /** Names of the steps by ID. */
        steps: Readonly<Record<string, string>>;
        /** Names of the branches by the ID of their edge. */
        branches: Readonly<Record<string, string>>;
        here?: undefined;
      }
    | { names: "here"; /** Words at the active step. */ here: string; steps?: undefined; branches?: undefined }
  );

export function WideRoute({ graph, field, states = {}, label, slot, names, steps, branches, here, ...rest }: WideRouteProps) {
  const reading = read(graph);
  const every = names === "choice" && reading.breadth === 1;
  const wanted = reading.breadth > 3 ? 3.9 : reading.breadth > 2 ? 4.4 : 5.5;
  return (
    <Across
      {...rest}
      role="img"
      aria-label={label}
      data-names={every ? "all" : names}
      graph={graph}
      field={field}
      states={states}
      room={names}
      slot={slot ?? (names === "here" ? 3 : wanted)}
      step={({ id, type }, place) => {
        const state = stateOf(states, id);
        const branch = branches?.[branchInto(graph, reading, id)?.id ?? ""];
        return (
          <div className="wm-stop" {...place}>
            {/* The picture around it has the name: nothing inside is spoken. */}
            <StepSign kind={type} state={state} aria-hidden={undefined} />
            {branch && (
              <em>
                <span>{branch}</span>
              </em>
            )}
            {steps && (every || type === "decision") && (
              <b>
                <span>{steps[id]}</span>
              </b>
            )}
            {here && state === "active" && <small>{here}</small>}
          </div>
        );
      }}
      pass={
        branches &&
        ((pass, place) => (
          <div className="wm-stop" data-pass="" {...place}>
            <em>
              <span>{branches[graph.edges[pass.edge]?.id ?? ""]}</span>
            </em>
          </div>
        ))
      }
    />
  );
}
