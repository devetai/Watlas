/** One map alone in the page, or in a dialog on the whole screen. `window.lab` draws it for the browser tests. */
import type { Workflow } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import "@watlas/design-system/tokens/tokens.css";
import "@watlas/design-system/foundations/base.css";
import { WorkflowMap, type WorkflowMapProps } from "../../src/map";
import { generated } from "../support/graphs";
import { everySession, follow } from "../support/walk";
import "./lab.css";

type Locale = "vi" | "en";
export type Drawing = { session?: Session | null; view?: string | null; overview?: boolean; locale?: Locale; dialog?: boolean };
declare global {
  interface Window {
    MAPS: Record<Locale, Workflow[]>;
    lab: typeof lab;
  }
}

function Phone(props: WorkflowMapProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog className="phone" ref={dialog} aria-label="Sơ đồ">
      <h2>Sơ đồ</h2>
      <WorkflowMap {...props} overview />
    </dialog>
  );
}

const made = generated();
let root: Root | undefined;
const graph = (id: string, locale: Locale = "vi") => (window.MAPS[locale].find(w => w.id === id) ?? made.find(w => w.id === id)) as Workflow;

const lab = {
  calls: [] as string[],
  ids: { vi: window.MAPS.vi.map(w => w.id), made: made.map(w => w.id) },
  graph,
  sessions: (id: string) => everySession(graph(id)),
  follow: (id: string, steps: number, picks?: number[]) => follow(graph(id), steps, picks),
  clear() {
    root?.unmount();
    root = undefined;
    lab.calls.length = 0;
  },
  draw(id: string, { session = null, view, overview, locale = "vi", dialog }: Drawing = {}) {
    const workflow = graph(id, locale);
    root ??= createRoot(document.getElementById("root") as HTMLElement);
    const props: WorkflowMapProps = {
      locale,
      workflow,
      session,
      view: view ?? session?.activeNodeId ?? workflow.entryNode,
      overview,
      onPreview: step => lab.calls.push(step),
    };
    flushSync(() => root?.render(<div className="column">{dialog ? <Phone {...props} /> : <WorkflowMap {...props} />}</div>));
  },
};
window.lab = lab;
