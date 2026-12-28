import type { Workflow } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { BaseEdge, type EdgeProps, Background, MarkerType, ReactFlow, type ReactFlowInstance, type Node, type Edge } from "@xyflow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import "@xyflow/react/dist/style.css";
import "./diagram.css";
import { diagramModel, dimensions, layout, texts } from "./model";
export { diagramModel, layout } from "./model";

type Props = {
  locale: keyof typeof texts;
  workflow: Workflow;
  session: Session | null;
  view: string | null;
  onPreview(id: string): void;
  /** Show the whole diagram even when that makes its text too small to read. */
  overview?: boolean;
};
const symbols = { active: "→", completed: "✓", available: "○", inactive: "–" };
const fit = { padding: "16px" as const, minZoom: 0.004, maxZoom: 1.4 };
// Below this the 17px labels drop under 10px on screen.
const readableZoom = 0.6;
const margin = 16;

// Preserve Dagre waypoints so a branch that skips a rank goes around its nodes.
function RoutedEdge(props: EdgeProps) {
  const points = props.data?.route as {x: number; y: number}[] | undefined;
  const via = (points ?? []).map(p => `L ${p.x} ${p.y}`).join(" ");
  const path = `M ${props.sourceX} ${props.sourceY} ${via} L ${props.targetX} ${props.targetY}`;
  return <BaseEdge path={path} markerEnd={props.markerEnd} style={props.style}
    labelX={points?.[0]?.x} labelY={points?.[0]?.y} label={props.label}
    labelStyle={props.labelStyle} labelBgStyle={props.labelBgStyle} />;
}
const edgeTypes = { routed: RoutedEdge };

export function WorkflowDiagram({locale, workflow, session, view, onPreview, overview = false}: Props) {
  const text = texts[locale];
  const canvas = useRef<HTMLDivElement>(null);
  const flow = useRef<ReactFlowInstance | null>(null);
  const [visible, setVisible] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const fitted = useRef(1);
  const enlarged = useRef(false);
  function settleZoom(next: boolean) {
    const back = enlarged.current && !next;
    enlarged.current = next;
    setZoomed(next);
    // An overview cannot be dragged, so it always shows the whole map again.
    if (overview && back) void flow.current?.fitView(fit);
  }
  const positions = useMemo(() => layout(workflow), [workflow]);

  // Center a node that is (partly) outside the canvas; leave the rest alone.
  function reveal(id: string | null, zoom?: number) {
    const instance = flow.current;
    const box = canvas.current?.getBoundingClientRect();
    const place = positions.nodes.find(({ node }) => node.id === id)?.position;
    if (!instance || !box || !place) return;
    const now = instance.getViewport();
    const left = place.x * now.zoom + now.x;
    const top = place.y * now.zoom + now.y;
    if (zoom === undefined && left >= 0 && top >= 0 && left + dimensions.width * now.zoom <= box.width && top + dimensions.height * now.zoom <= box.height) return;
    // Center it, but do not waste the canvas on the space beyond the diagram.
    const scale = zoom ?? now.zoom;
    const fitAxis = (size: number, center: number, extent: number) => {
      const edge = size - extent * scale - margin;
      return edge >= margin ? (size - extent * scale) / 2 : Math.min(margin, Math.max(edge, size / 2 - center * scale));
    };
    void instance.setViewport({
      x: fitAxis(box.width, place.x + dimensions.width / 2, Math.max(...positions.nodes.map(({ position }) => position.x)) + dimensions.width),
      y: fitAxis(box.height, place.y + dimensions.height / 2, Math.max(...positions.nodes.map(({ position }) => position.y)) + dimensions.height),
      zoom: scale,
    });
  }
  const start = async () => {
    await flow.current?.fitView(fit);
    fitted.current = flow.current?.getZoom() ?? 1;
    settleZoom(false);
    if (!overview && (flow.current?.getZoom() ?? 1) < readableZoom) reveal(view, readableZoom);
  };
  const latest = useRef({ reveal, start });
  latest.current = { reveal, start };
  useEffect(() => latest.current.reveal(view), [view]);
  useEffect(() => {
    const host = canvas.current;
    if (!host) return;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      const rect = entry?.contentRect;
      const shown = Boolean(rect?.width && rect.height);
      setVisible(shown);
      cancelAnimationFrame(frame);
      if (shown) frame = requestAnimationFrame(() => void latest.current.start());
      else flow.current = null;
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const model = useMemo(() => diagramModel(workflow, session, view, positions, text),
    [workflow, session, view, positions, text]);
  const nodes: Node[] = model.nodes.map(node => ({
    id: node.id,
    position: node.position,
    style: dimensions,
    data: { label: <>
      <span className="diagram-label" title={node.label}>{node.label}</span>
      {node.state !== "available" && <span className="diagram-state">{symbols[node.state]} {text[node.state]}</span>}
    </> },
    className: [node.state, node.terminal && "terminal", node.preview && "preview"].filter(Boolean).join(" "),
    ariaLabel: node.ariaLabel,
    ariaRole: "button",
    deletable: false,
  }));
  const nodeLabels = new Map(model.nodes.map(node => [node.id, node.label]));
  const edges: Edge[] = model.edges.map(edge => {
    const stroke = edge.selected ? "var(--accent)" : "var(--muted)";
    return {
      id: edge.id, source: edge.source, target: edge.target,
      type: "routed", data: { route: edge.route }, label: edge.label,
      labelStyle: { fill: "var(--ink)", fontSize: 16 },
      labelBgStyle: { fill: "var(--surface)" },
      style: { stroke, strokeWidth: edge.selected ? 3 : 2, strokeDasharray: edge.inactive ? "6 6" : "none" },
      markerEnd: { type: MarkerType.ArrowClosed, color: stroke },
      ariaLabel: `${text.edge(nodeLabels.get(edge.source), nodeLabels.get(edge.target))}${edge.label ? ` · ${edge.label}` : ""}${edge.selected ? ` · ${text.chosen}` : edge.inactive ? ` · ${text.inactive}` : ""}`,
      selectable: false, deletable: false,
    };
  });
  return <div className="watlas-diagram">
    <div className={overview && !zoomed ? "diagram-canvas still" : "diagram-canvas"} ref={canvas}>
      {visible && <ReactFlow aria-label={text.map} edgeTypes={edgeTypes} nodes={nodes} edges={edges} fitView fitViewOptions={fit}
        panOnDrag={!overview || zoomed} zoomOnScroll={false} preventScrolling={false}
        minZoom={fit.minZoom} maxZoom={2} nodesDraggable={false} nodesConnectable={false}
        edgesFocusable={false} edgesReconnectable={false} deleteKeyCode={null}
        onMoveEnd={(_, { zoom }) => settleZoom(zoom > fitted.current * 1.02)}
        onInit={instance => { flow.current = instance; void latest.current.start(); }}
        ariaLabelConfig={{"node.a11yDescription.default": text.instructions, "node.a11yDescription.keyboardDisabled": text.instructions}}
        onNodesChange={changes => {
          const picked = changes.getByType("select").find(change => change.selected);
          if (picked) onPreview(picked.id);
        }}>
        <Background gap={24} color="var(--line)" />
      </ReactFlow>}
    </div>
    <div className="diagram-controls">
      <button className="button" type="button" aria-label={text.zoomIn} onClick={() => void flow.current?.zoomIn()}>+</button>
      <button className="button" type="button" aria-label={text.zoomOut} onClick={() => void flow.current?.zoomOut()}>−</button>
      <button className="button" type="button" onClick={() => void flow.current?.fitView(fit)}>{text.fit}</button>
    </div>
    <details className="diagram-steps" open>
      <summary>{text.steps}</summary>
      <ul>{model.nodes.map(node => <li key={node.id}>
        <button type="button" data-id={node.id} aria-label={node.ariaLabel}
          aria-pressed={view === node.id} className={`button ${node.state}`} onClick={() => onPreview(node.id)}>
          <span>{node.label}{node.decision && <small> · {text.decision}</small>}</span>
          {node.state !== "available" && <span className="diagram-state">{symbols[node.state]} {text[node.state]}</span>}
        </button>
      </li>)}</ul>
    </details>
  </div>;
}
