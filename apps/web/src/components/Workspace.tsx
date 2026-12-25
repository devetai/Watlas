import { useEffect, useRef, useState } from "react";
import type { Workflow } from "@watlas/contracts";
import { WorkflowDiagram } from "@watlas/diagram";
import {
  type Action, type Session, canComplete, itemKey, nodeOf, progressSummary,
  start, transition, wouldInvalidate,
} from "@watlas/workflow-core";
import type { CatalogEntry } from "../catalog";
import { readProgress, saveProgress } from "../lib/progress";
import { Content } from "./Content";
import "./workspace.css";

type Props = { workflow: Workflow; content: CatalogEntry["content"] };
const unavailable = "Trình duyệt không cho phép lưu tiến độ. Bạn vẫn có thể tiếp tục trong trang này.";

export default function Workspace({ workflow, content }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [transitionError, setTransitionError] = useState(false);
  const [requiresReset, setRequiresReset] = useState(false);
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [showDiagram, setShowDiagram] = useState(false);
  const memoryOnly = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = matchMedia("(max-width: 767px)");
    const sync = () => {
      if (!media.matches) {
        dialog.current?.close();
        setShowDiagram(false);
      }
      setMobile(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    try {
      const saved = readProgress(workflow, localStorage);
      memoryOnly.current = !!saved.warning && !saved.requiresReset;
      setSession(saved.session);
      setWarning(saved.warning);
      setRequiresReset(saved.requiresReset);
    } catch {
      memoryOnly.current = true;
      setWarning(unavailable);
    }
    return () => media.removeEventListener("change", sync);
  }, [workflow]);

  const active = session?.activeNodeId;
  const node = nodeOf(workflow, view ?? active ?? workflow.entryNode);
  const preview = node.id !== (active ?? workflow.entryNode);
  const progress = session && progressSummary(workflow, session);
  const finished = session?.status === "completed";
  const canChangeDecision = !!session && preview && node.type === "decision" &&
    session.completedNodeIds.includes(node.id);
  const ready = session && canComplete(workflow, session, node.id);
  const hasRequiredItems = node.checklist?.some(item => item.required);
  const gateHelp = node.type === "checkpoint"
    ? (hasRequiredItems
      ? "Đánh dấu các mục bắt buộc và xác nhận đã kiểm tra kết quả để hoàn thành bước."
      : "Xác nhận đã kiểm tra kết quả để hoàn thành bước.")
    : "Đánh dấu các mục bắt buộc trong checklist để hoàn thành bước.";

  function focusGuide() {
    requestAnimationFrame(() => {
      workspace.current?.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    });
  }

  function inspect(id: string) {
    dialog.current?.close();
    setView(id);
    focusGuide();
  }

  function persist(next: Session) {
    setTransitionError(false);
    setSession(next);
    setView(null);
    setRequiresReset(false);
    if (memoryOnly.current) return;
    try {
      setWarning(saveProgress(workflow, next, localStorage));
    } catch {
      memoryOnly.current = true;
      setWarning(unavailable);
    }
  }

  function restart() {
    if ((requiresReset || session) &&
        !window.confirm("Xóa tiến độ đã lưu và bắt đầu lại workflow?")) return;
    persist(start(workflow));
    focusGuide();
  }

  function dispatch(action: Action) {
    if (!session) return;
    if (action.type === "choose" &&
        wouldInvalidate(workflow, session, action.nodeId, action.optionId) &&
        !window.confirm("Đổi nhánh sẽ xóa tiến độ sau lựa chọn này. Tiếp tục?")) return;
    try {
      persist(transition(workflow, session, action));
    } catch {
      setTransitionError(true);
      return;
    }
    if (action.type === "choose" || action.type === "complete") focusGuide();
  }

  // Reserve workspace space during static-first hydration; the no-JS stylesheet
  // hides this inert loading region so the static summary stays accessible.
  if (mobile === null) return (
    <section className="workspace workspace-loading" aria-label="Không gian workflow" aria-busy="true">
      <div className="workspace-bar"><output>Đang chuẩn bị workflow…</output></div>
    </section>
  );
  const diagram = !mobile || showDiagram ? (
    <WorkflowDiagram workflow={workflow} session={session} view={node.id} onPreview={inspect} />
  ) : null;

  return (
    <section ref={workspace} className="workspace" aria-label="Không gian workflow">
      <div className="workspace-bar">
        <span className="workspace-progress" aria-live="polite">
          {progress ? (progress.total === null
            ? `${progress.completed} bước đã xong`
            : `${progress.completed}/${progress.total} bước`) : "Chưa bắt đầu"}
        </span>
        <div className="workspace-actions">
          {mobile && (
            <button type="button" aria-haspopup="dialog" onClick={() => {
              dialog.current?.showModal();
              setShowDiagram(true);
            }}>Xem sơ đồ</button>
          )}
          {session && <button type="button" onClick={restart}>Đặt lại</button>}
        </div>
      </div>
      {transitionError && <p className="workspace-warning" role="alert">Không thể cập nhật bước này. Hãy kiểm tra các mục bắt buộc và thử lại.</p>}
      {warning && <output className="workspace-warning">{warning}</output>}
      <div className="workspace-grid">
        {mobile ? (
          <dialog ref={dialog} aria-label="Sơ đồ quy trình" onClose={() => setShowDiagram(false)}>
            <div className="workspace-actions">
              <strong>Sơ đồ quy trình</strong>
              <button type="button" onClick={() => dialog.current?.close()}>Đóng sơ đồ</button>
            </div>
            {diagram}
          </dialog>
        ) : <div className="workspace-map">{diagram}</div>}
        <div className="workspace-guide">
          {preview && (
            <div className="workspace-actions">
              <strong>Đang xem trước</strong>
              <button type="button" onClick={() => inspect(active ?? workflow.entryNode)}>
                {finished ? "Về kết quả" : session ? "Về bước đang làm" : "Về đầu quy trình"}
              </button>
            </div>
          )}
          <h2 ref={heading} tabIndex={-1}>
            {node.type === "end" ? (finished && !preview ? "Hoàn thành workflow" : "Kết thúc quy trình") : node.label}
          </h2>
          {preview && <p className="workspace-hint">{canChangeDecision
            ? "Bạn có thể đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa."
            : "Chỉ xem hướng dẫn; tiến độ không thay đổi."}</p>}
          {node.type === "start" && <p>Chọn một bước trên sơ đồ để đọc trước hướng dẫn, hoặc bắt đầu để làm từng bước.</p>}
          {node.type === "end" && finished && !preview && <a href="/vi/explore/">Khám phá workflow khác</a>}
          {!session && <>
            {preview && <p className="workspace-hint">Khi bắt đầu, workflow sẽ mở bước đầu tiên.</p>}
            <button type="button" className="primary-action" onClick={restart}>
              {requiresReset ? "Đặt lại tiến độ" : "Bắt đầu workflow"}
            </button>
          </>}
          <Content key={node.id} blocks={content[node.id] ?? []} />
          {node.options?.map(option => (
            <button key={option.id} className="choice" type="button"
              aria-pressed={session?.decisions[node.id] === option.id}
              disabled={!session || (preview && !session.completedNodeIds.includes(node.id))}
              onClick={() => dispatch({ type: "choose", nodeId: node.id, optionId: option.id })}>
              {option.label}
            </button>
          ))}
          {!!node.checklist?.length && (
            <fieldset disabled={!session || preview}>
              <legend>Checklist</legend>
              {node.checklist.map(item => (
                <label key={item.id}>
                  <input type="checkbox" checked={session?.checklist[itemKey(node.id, item.id)] === true}
                    onChange={event => dispatch({ type: "toggle", nodeId: node.id, itemId: item.id, checked: event.target.checked })} />
                  <span>{item.label}{item.required && <small> · Bắt buộc</small>}</span>
                </label>
              ))}
            </fieldset>
          )}
          {node.type === "checkpoint" && (
            <label>
              <input type="checkbox" disabled={!session || preview}
                checked={session?.checkpoints[node.id] === true}
                onChange={event => dispatch({ type: "confirm", nodeId: node.id, checked: event.target.checked })} />
              Đã kiểm tra kết quả theo hướng dẫn
            </label>
          )}
          {session && !preview && (node.type === "action" || node.type === "checkpoint") && <>
            {!ready && <p className="workspace-hint" id="workflow-gate-help">{gateHelp}</p>}
            <button type="button" className="primary-action" disabled={!ready}
              aria-describedby={ready ? undefined : "workflow-gate-help"}
              onClick={() => dispatch({ type: "complete", nodeId: node.id })}>Hoàn thành bước này</button>
          </>}
        </div>
      </div>
    </section>
  );
}
