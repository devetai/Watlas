/** What the engine knows about a graph and a session, for every form of the map. The only place with rules about sessions; it knows no layout. */
import type { Workflow } from "@watlas/contracts";
import { outgoing, selectedPath, type Session } from "@watlas/workflow-core";

const vi = {
  active: "Đang làm", completed: "Đã hoàn thành", available: "Có thể xem", inactive: "Nhánh không chọn", decision: "Quyết định",
  instructions: "Nhấn Enter hoặc phím cách để xem trước bước này.", map: "Sơ đồ các bước và nhánh", steps: "Danh sách bước",
  zoomIn: "Phóng to", zoomOut: "Thu nhỏ", fit: "Vừa khung", chosen: "Đường đi đã chọn", edge: (from = "", to = "") => `Từ ${from} đến ${to}`,
};
const en: typeof vi = {
  active: "In progress", completed: "Completed", available: "Available", inactive: "Branch not taken", decision: "Decision",
  instructions: "Press Enter or Space to preview this step.", map: "Map of steps and branches", steps: "List of steps",
  zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit to view", chosen: "Chosen path", edge: (from = "", to = "") => `From ${from} to ${to}`,
};
/** What the diagram says itself, per language of the page. */
export const texts = { vi, en };
export type State = "active" | "completed" | "available" | "inactive";

export function graphState(workflow: Workflow, session: Session | null) {
  // Before a decision, all its branches remain available. A shared descendant
  // stays available when another route still reaches it.
  const reachable = new Set([workflow.entryNode]);
  const visibleEdges = new Set<string>();
  for (const id of reachable) {
    const decision = session?.decisions[id];
    for (const edge of outgoing(workflow, id)) {
      if (!decision || decision === edge.option) {
        reachable.add(edge.target);
        visibleEdges.add(edge.id);
      }
    }
  }
  const path = session ? selectedPath(workflow, session.decisions) : [];
  const done = new Set(session?.completedNodeIds);
  if (session) done.add(workflow.entryNode);
  if (session?.status === "completed") done.add(session.activeNodeId);
  function stateOf(id: string): State {
    if (done.has(id)) return "completed";
    if (id === session?.activeNodeId) return "active";
    return reachable.has(id) ? "available" : "inactive";
  }
  return { stateOf, visibleEdges, path };
}
