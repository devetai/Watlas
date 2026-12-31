/** The workflow map, upright, with typeset names. It reports a press and changes nothing. */
import type { Workflow } from "@watlas/contracts";
import { Drawing } from "@watlas/design-system/cartography/drawing";
import type { LineState, StepKind } from "@watlas/design-system/cartography/graph";
import { Mark } from "@watlas/design-system/cartography/marks";
import { RouteKey } from "@watlas/design-system/cartography/route-key";
import { RouteLine } from "@watlas/design-system/cartography/route-line";
import { Button } from "@watlas/design-system/primitives/button";
import { VisuallyHidden } from "@watlas/design-system/primitives/visually-hidden";
import type { Session } from "@watlas/workflow-core";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type MapRows, mapRows, type Row } from "./rows";
import { type MapText, mapTexts } from "./texts";
import { useZoom } from "./zoom";
import "./map.css";

export type WorkflowMapProps = {
  locale: keyof typeof mapTexts;
  workflow: Workflow;
  session: Session | null;
  view: string | null;
  onPreview(id: string): void;
  /** On a phone: zooming out ends in the whole map. */
  overview?: boolean;
};

const REM = 16;
const STEP_KINDS: readonly StepKind[] = ["action", "decision", "checkpoint"];
const LINE_STATES: readonly Exclude<LineState, "unavailable">[] = ["done", "next", "ahead", "alternative"];

type RowProps = { row: Row; left: number; right: number; shown: boolean; onPreview(id: string): void };

const MapRow = memo(function MapRow({ row, left, right, shown, onPreview }: RowProps) {
  const width = left + right;
  const gutter = `${width / REM}rem`;
  return (
    <li data-state={row.state} data-pass={row.id === undefined || undefined}>
      {/* The last row has none: an empty drawing would hang out of the map. */}
      {row.lines.length > 0 && (
        <Drawing className="wm-lines" width={gutter} viewBox={`${-left} 0 ${width} 100`} preserveAspectRatio="none">
          {row.shading && <path className="wm-shade" d={row.shading} />}
          {row.lines.map(line => (
            <RouteLine key={`${line.state} ${line.trunk}`} {...line} />
          ))}
        </Drawing>
      )}
      <Drawing className="wm-mark" width={gutter} height="1.75rem" viewBox={`${-left} -14 ${width} 28`}>
        {row.apart && <path className="wm-lead" d={`M${row.x + (row.id === undefined ? 3 : 14)} 0H${right - 2}`} />}
        {row.id === undefined ? <circle className="wm-pass solid" cx={row.x} r="2.6" /> : <Mark kind={row.kind} state={row.state} at={[row.x, 0]} />}
        {row.id !== undefined && row.begin && <circle className="wm-begin" cx={row.x} r="11.5" />}
      </Drawing>
      {row.id === undefined ? (
        <p>
          <em>{row.branch}</em>
          <VisuallyHidden>, {row.from}, </VisuallyHidden>
          <small>
            {row.word && `${row.word} · `}
            {row.straight}
          </small>
        </p>
      ) : (
        <button type="button" data-id={row.id} aria-label={row.spoken} aria-pressed={shown} aria-current={row.state === "active" ? "step" : undefined} onClick={() => onPreview(row.id)}>
          <span className="wm-name">{row.name}</span>{" "}
          {/* Without the space a screen reader and voice control read the name and the state as one word. */}
          {(row.word || row.branch) && (
            <small>
              {row.word && <span data-here={row.here || undefined}>{row.word}</span>}
              {row.word && row.branch && " · "}
              {row.branch}
            </small>
          )}
        </button>
      )}
    </li>
  );
}, sameRow);

/** Most rows stay the same when a session moves on. */
function sameRow(a: RowProps, b: RowProps) {
  const same = a.shown === b.shown && a.left === b.left && a.right === b.right && a.onPreview === b.onPreview;
  return same && (a.row === b.row || JSON.stringify(a.row) === JSON.stringify(b.row));
}

type StepsProps = { map: MapRows; view: string | null; label: string; onPreview(id: string): void };

const Steps = memo(function Steps({ map: { rows, left, right }, view, label, onPreview }: StepsProps) {
  return (
    <ol className="wm" aria-label={label}>
      {rows.map(row => (
        <MapRow key={row.key} row={row} left={left} right={right} shown={row.id !== undefined && row.id === view} onPreview={onPreview} />
      ))}
    </ol>
  );
});

/** The words to the shapes. They depend on the workflow alone. */
const Key = memo(function Key({ workflow, text }: { workflow: Workflow; text: MapText }) {
  return (
    <RouteKey
      field={workflow.domain}
      title={text.key}
      steps={STEP_KINDS.filter(kind => workflow.nodes.some(node => node.type === kind)).map(kind => ({ kind, name: text.kinds[kind] }))}
      lines={LINE_STATES.map(state => ({ state, name: text.lines[state] }))}
    />
  );
});

/** What the map shows of a session. A ticked box or a confirmation is not in it: then nothing is drawn again. */
const shownOf = (session: Session | null) => session && JSON.stringify([session.activeNodeId, session.status, session.completedNodeIds, session.decisions]);

export function WorkflowMap({ locale, workflow, session, view, onPreview, overview = false }: WorkflowMapProps) {
  const text = mapTexts[locale];
  const shown = shownOf(session);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `shown` stands for the session
  const map = useMemo(() => mapRows(workflow, session, text), [workflow, shown, text]);
  const canvas = useRef<HTMLDivElement>(null);
  const zoom = useZoom(canvas, view, overview);
  const latest = useRef(onPreview);
  useLayoutEffect(() => {
    latest.current = onPreview;
  });
  const press = useCallback((id: string) => latest.current(id), []);
  useEffect(() => zoom.reveal(view), [zoom, view]);
  return (
    <div className="wm-box" data-field={workflow.domain}>
      {/* Above the map: always in view with it, also where the map ends at the edge of the screen. */}
      <div className="wm-tools">
        <Button look="plain" aria-label={text.zoomIn} onClick={() => zoom.by(1.2)}>
          +
        </Button>
        <Button look="plain" aria-label={text.zoomOut} onClick={() => zoom.by(1 / 1.2)}>
          −
        </Button>
        <Button look="plain" onClick={() => zoom.fit()}>
          {text.fit}
        </Button>
      </div>
      <div className="wm-canvas" ref={canvas}>
        <Steps map={map} view={view} label={text.map} onPreview={press} />
      </div>
      <Key workflow={workflow} text={text} />
    </div>
  );
}
