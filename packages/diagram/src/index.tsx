import type { Workflow } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { BaseEdge, type EdgeProps, Background, MarkerType, ReactFlow, type ReactFlowInstance, type Node, type Edge } from "@xyflow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import "@xyflow/react/dist/style.css";
import "./diagram.css";
import { diagramModel, dimensions, labels, layout } from "./model";
export { diagramModel, layout } from "./model";

type Props = {
  workflow: Workflow;
  session: Session | null;
  view: string | null;
  onPreview(id: string): void;
};
const symbols = { active: "→", completed: "✓", available: "○", inactive: "–" };
const fit = { padding: "16px" as const, minZoom: 0.004, maxZoom: 1.4 };
const instructions = "Nhấn Enter hoặc phím cách để xem trước bước này.";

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

export function WorkflowDiagram({workflow, session, view, onPreview}: Props) {
  const canvas = useRef<HTMLDivElement>(null);
  const flow = useRef<ReactFlowInstance | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const host = canvas.current;
    if (!host) return;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      const rect = entry?.contentRect;
      const shown = Boolean(rect?.width && rect.height);
      setVisible(shown);
      cancelAnimationFrame(frame);
      if (shown) frame = requestAnimationFrame(() => void flow.current?.fitView(fit));
      else flow.current = null;
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const positions = useMemo(() => layout(workflow), [workflow]);
  const model = useMemo(() => diagramModel(workflow, session, view, positions),
    [workflow, session, view, positions]);
  const nodes: Node[] = model.nodes.map(node => ({
    id: node.id,
    position: node.position,
    style: dimensions,
    data: { label: <>
      <span className="diagram-label" title={node.label}>{node.label}</span>
      <span className="diagram-state">{symbols[node.state]} {labels[node.state]}</span>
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
      ariaLabel: `Từ ${nodeLabels.get(edge.source)} đến ${nodeLabels.get(edge.target)}${edge.label ? ` · ${edge.label}` : ""}${edge.selected ? " · Đường đi đã chọn" : edge.inactive ? " · Nhánh không chọn" : ""}`,
      selectable: false, deletable: false,
    };
  });
  return <div className="watlas-diagram">
    <div className="diagram-canvas" ref={canvas}>
      {visible && <ReactFlow aria-label="Sơ đồ các bước và nhánh" edgeTypes={edgeTypes} nodes={nodes} edges={edges} fitView fitViewOptions={fit}
        minZoom={fit.minZoom} maxZoom={2} nodesDraggable={false} nodesConnectable={false}
        edgesFocusable={false} edgesReconnectable={false} deleteKeyCode={null}
        onInit={instance => { flow.current = instance; }}
        ariaLabelConfig={{"node.a11yDescription.default": instructions, "node.a11yDescription.keyboardDisabled": instructions}}
        onNodesChange={changes => {
          const picked = changes.getByType("select").find(change => change.selected);
          if (picked) onPreview(picked.id);
        }}>
        <Background gap={24} color="var(--line)" />
      </ReactFlow>}
    </div>
    <div className="diagram-controls">
      <button type="button" aria-label="Phóng to" onClick={() => void flow.current?.zoomIn()}>+</button>
      <button type="button" aria-label="Thu nhỏ" onClick={() => void flow.current?.zoomOut()}>−</button>
      <button type="button" onClick={() => void flow.current?.fitView(fit)}>Vừa khung</button>
    </div>
    <details className="diagram-steps" open>
      <summary>Danh sách bước</summary>
      <ul>{model.nodes.map(node => <li key={node.id}>
        <button type="button" data-id={node.id} aria-label={node.ariaLabel}
          aria-pressed={view === node.id} className={node.state} onClick={() => onPreview(node.id)}>
          <span>{node.label}</span>
          <span className="diagram-state">{symbols[node.state]} {labels[node.state]}</span>
        </button>
      </li>)}</ul>
    </details>
  </div>;
}
