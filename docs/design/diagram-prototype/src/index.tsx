/** The workflow map. Same properties as WorkflowDiagram in packages/diagram. It reads a session and reports a press; it changes nothing. */
import type { Workflow, WorkflowNode } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { memo, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import "./map.css";
import { lineStates, mapModel, type MapModel, type Row, type Text, texts } from "./model";
import { layout } from "./model/layout";
import { useZoom } from "./zoom";

type Props = {
  locale: keyof typeof texts;
  workflow: Workflow;
  session: Session | null;
  view: string | null;
  onPreview(id: string): void;
  /** On a phone: zooming out ends in the whole map. */
  overview?: boolean;
};
const symbols = { active: "→", completed: "✓", available: "", inactive: "–" };
const shapes: Record<WorkflowNode["type"], ReactNode> = {
  start: <circle r="6" />,
  action: <rect x="-6" y="-6" width="12" height="12" rx="3" />,
  decision: <path d="M0-8.5 8.5 0 0 8.5-8.5 0z" />,
  checkpoint: <path d="M0-8 8.5 6.5h-17z" />,
  end: <><circle r="7.5" /><circle className="map-core" r="3" /></>,
};

type RowProps = { row: Row; width: number; shown: boolean; text: Text; onPreview(id: string): void };
const MapRow = memo(function MapRow({ row, width, shown, text, onPreview }: RowProps) {
  const { step, x } = row, state = step?.state ?? (row.gone ? "inactive" : "available");
  return <li className={`${state}${step ? "" : " map-pass"}`}>
    {/* The last row has none: an empty drawing would hang out of the map. */}
    {Object.keys(row.paths).length > 0 && <svg className={row.trunk ? "map-lines trunk" : "map-lines"} width={width} viewBox={`0 0 ${width} 100`} preserveAspectRatio="none" aria-hidden="true">
      {lineStates.map(s => row.paths[s] && <path key={s} className={s} d={row.paths[s]} />)}
    </svg>}
    <svg className="map-sign" width={width} height="28" viewBox={`0 -14 ${width} 28`} aria-hidden="true">
      {row.option !== undefined && <path className="map-lead" d={`M${x + 12} 0H${width}`} />}
      <g transform={`translate(${x} 0)`}>{state === "active" && <circle className="map-halo" r="12.5" />}{row.step ? shapes[row.kind] : <circle r="3" />}</g>
    </svg>
    {row.step && step
      ? <button type="button" data-id={step.id} aria-label={row.ariaLabel} aria-pressed={shown} aria-current={state === "active" ? "step" : undefined} onClick={() => onPreview(step.id)}>
        <span className="map-name">{step.label}</span>
        {state !== "available" && <> <small><span aria-hidden="true">{symbols[state]} </span>{text[state]}</small></>}
        {row.option && <> <small className="map-option">{text.branch}: <em>{row.option}</em></small></>}
      </button>
      : <p><small className="map-option">{text.branch}: <em>{row.option}</em></small><span className="map-said">, {row.from}, </span> <small>{row.gone ? `${symbols.inactive} ${text.inactive}, ` : ""}{text.straight(row.pass ?? "")}</small></p>}
  </li>;
}, (a, b) => a.shown === b.shown && a.width === b.width && a.text === b.text && a.onPreview === b.onPreview && sameRow(a.row, b.row));
const sameRow = (a: Row, b: Row) => a.key === b.key && a.x === b.x && a.option === b.option && a.gone === b.gone && a.pass === b.pass &&
  a.step?.state === b.step?.state && a.step?.label === b.step?.label && a.ariaLabel === b.ariaLabel && lineStates.every(s => a.paths[s] === b.paths[s]);

const Steps = memo(function Steps({ model, view, text, onPreview }: { model: MapModel; view: string | null; text: Text; onPreview(id: string): void }) {
  return <ol className={model.width > 300 ? "diagram-steps wide" : "diagram-steps"} aria-label={text.map}>
    {model.rows.map(row => <MapRow key={row.key} row={row} width={model.width} shown={!!row.step && row.step.id === view} text={text} onPreview={onPreview} />)}
  </ol>;
});

export function WorkflowMap({ locale, workflow, session, view, onPreview, overview = false }: Props) {
  const text = texts[locale];
  const place = useMemo(() => layout(workflow), [workflow]);
  const model = useMemo(() => mapModel(workflow, session, place, text), [workflow, session, place, text]);
  const canvas = useRef<HTMLDivElement>(null);
  const zoom = useZoom(canvas, view, overview);
  const latest = useRef(onPreview);
  useLayoutEffect(() => { latest.current = onPreview; });
  const press = useCallback((id: string) => latest.current(id), []);
  useEffect(() => zoom.reveal(view), [zoom, view]);
  return <div className="watlas-diagram watlas-map">
    {/* Above the map, which ends at the edge of the screen: here they are always in view with it. */}
    <div className="diagram-controls">
      <button className="button" type="button" aria-label={text.zoomIn} onClick={() => zoom.by(1.2)}>+</button>
      <button className="button" type="button" aria-label={text.zoomOut} onClick={() => zoom.by(1 / 1.2)}>−</button>
      <button className="button" type="button" onClick={() => zoom.fit()}>{text.fit}</button>
    </div>
    <div className="diagram-canvas" ref={canvas}>
      <Steps model={model} view={view} text={text} onPreview={press} />
    </div>
  </div>;
}
