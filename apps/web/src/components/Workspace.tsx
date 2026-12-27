import { useEffect, useMemo, useRef, useState } from "react";
import { WorkflowDiagram } from "@watlas/diagram";
import {
  type Action, canComplete, itemKey, nodeOf, outgoing, progressSummary,
  selectedPath, transition, wouldInvalidate,
} from "@watlas/workflow-core";
import { unpackWorkspace } from "../lib/workspace-data";
import { Content } from "./Content";
import { useSession } from "./useSession";
import "./workspace.css";

const kinds: Record<string, string> = { action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra" };

type Props = {
  data: string;
  /** What the reader should have in hand at the end. */
  outputs?: string[];
  /** The following workflow of a learning path. */
  next?: { href: string; title: string };
};

export default function Workspace({ data, outputs = [], next }: Props) {
  const { workflow, content } = useMemo(() => unpackWorkspace(data), [data]);
  const [view, setView] = useState<string | null>(null);
  const { session, requiresReset, warning, notice, unsaved, diverged, canRetry, save, retry, keepMine, useStored, begin } = useSession(workflow, () => setView(null));
  const [transitionError, setTransitionError] = useState(false);
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [showDiagram, setShowDiagram] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = matchMedia("(max-width: 899px)");
    const sync = () => {
      if (!media.matches) {
        dialog.current?.close();
        setShowDiagram(false);
      }
      setMobile(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    // The interactive step list replaces the static one, which stays available on request.
    document.querySelector(".static-steps")?.removeAttribute("open");
    return () => media.removeEventListener("change", sync);
  }, []);

  // The overview link is static so it works before hydration; its words follow the progress.
  const state = session?.status;
  useEffect(() => {
    const link = document.getElementById("workflow-jump");
    if (link) link.textContent = state === "completed" ? "Xem lại kết quả" : state ? "Tiếp tục workflow" : "Đến hướng dẫn workflow";
  }, [state]);

  const active = session?.activeNodeId;
  const node = nodeOf(workflow, view ?? active ?? workflow.entryNode);
  const preview = node.id !== (active ?? workflow.entryNode);
  const progress = session && progressSummary(workflow, session);
  const finished = session?.status === "completed";
  const canChangeDecision = !!session && preview && node.type === "decision" &&
    session.completedNodeIds.includes(node.id);
  const ready = session && canComplete(workflow, session, node.id);
  const required = node.checklist?.filter(item => item.required) ?? [];
  const missing = required.filter(item => session?.checklist[itemKey(node.id, item.id)] !== true).length;
  const remaining = missing > 0 ? ` (còn ${missing} mục)` : "";
  const gateHelp = node.type === "checkpoint"
    ? (required.length
      ? `Đánh dấu các mục bắt buộc${remaining} và xác nhận đã kiểm tra kết quả để hoàn thành bước.`
      : "Xác nhận đã kiểm tra kết quả để hoàn thành bước.")
    : `Đánh dấu các mục bắt buộc trong checklist${remaining} để hoàn thành bước.`;

  // Steps the reader can page through: those on the way that is known so far.
  const steps = selectedPath(workflow, session?.decisions ?? {}).filter(id => {
    const { type } = nodeOf(workflow, id);
    return type === "start" ? !session : type !== "end" || finished;
  });
  const position = steps.indexOf(node.id);
  const previousStep = position > 0 ? nodeOf(workflow, steps[position - 1]) : null;
  const nextStep = position >= 0 && position < steps.length - 1 ? nodeOf(workflow, steps[position + 1]) : null;
  const choices = finished ? workflow.nodes.flatMap(item => {
    const option = item.options?.find(({ id }) => id === session.decisions[item.id]);
    return option ? [`${item.label} → ${option.label}`] : [];
  }) : [];

  function focusGuide() {
    requestAnimationFrame(() => {
      workspace.current?.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    });
  }

  // Links into the workspace lead to the current step, past the map in front of it.
  const enter = useRef(focusGuide);
  enter.current = focusGuide;
  const shown = mobile !== null;
  useEffect(() => {
    if (!shown) return;
    const link = document.getElementById("workflow-jump");
    const follow = () => enter.current();
    // Reload and Back return the reader to where they were; only a followed link leads to the step.
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (location.hash === "#workflow-workspace" && visit?.type === "navigate") follow();
    link?.addEventListener("click", follow);
    return () => link?.removeEventListener("click", follow);
  }, [shown]);

  function inspect(id: string) {
    dialog.current?.close();
    setView(id);
    focusGuide();
  }

  const unsavedBox = useRef<HTMLDivElement>(null);
  /** The buttons that settle unsaved work disappear with the problem. */
  function settle(action: () => boolean) {
    if (!action()) {
      // A failed choice is replaced by the retry button: keep the reader's place.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) unsavedBox.current?.querySelector("button")?.focus({ preventScroll: true });
      });
      return;
    }
    setView(null);
    focusGuide();
  }

  function restart() {
    if (requiresReset) {
      if (!window.confirm("Xóa tiến độ đã lưu của workflow này và bắt đầu lại từ đầu? Không thể hoàn tác.")) return;
    } else if (session && !window.confirm(`Xóa tiến độ đã lưu và bắt đầu lại workflow?${finished ? " Trạng thái hoàn thành cũng sẽ mất." : ""}`)) return;
    setTransitionError(false);
    begin();
    setView(null);
    focusGuide();
  }

  function branchWarning(nodeId: string, optionId: string) {
    const option = nodeOf(workflow, nodeId).options?.find(({ id }) => id === optionId);
    const done = session?.completedNodeIds ?? [];
    const lost = done.length - done.indexOf(nodeId) - 1;
    return `Đổi sang “${option?.label}”? ${lost > 0 ? `${lost} bước đã hoàn thành` : "Phần đã đánh dấu"} sau lựa chọn này sẽ bị xóa${finished ? " và workflow trở lại trạng thái đang làm" : ""}.`;
  }

  function dispatch(action: Action) {
    if (!session) return;
    if (action.type === "choose" &&
        wouldInvalidate(workflow, session, action.nodeId, action.optionId) &&
        !window.confirm(branchWarning(action.nodeId, action.optionId))) return;
    let result: typeof session;
    try {
      result = transition(workflow, session, action);
    } catch {
      setTransitionError(true);
      return;
    }
    setTransitionError(false);
    const saved = save(result);
    setView(null);
    if (!saved || action.type === "choose" || action.type === "complete") focusGuide();
  }

  // Reserve workspace space during static-first hydration; the no-JS stylesheet
  // hides this inert loading region so the static summary stays accessible.
  if (mobile === null) return (
    <section className="workspace workspace-loading" aria-label="Không gian workflow" aria-busy="true">
      <div className="workspace-bar"><output>Đang chuẩn bị workflow…</output></div>
    </section>
  );
  const diagram = !mobile || showDiagram ? (
    <WorkflowDiagram workflow={workflow} session={session} view={node.id} onPreview={inspect} overview={mobile} />
  ) : null;

  return (
    <section ref={workspace} className="workspace" aria-label="Không gian workflow">
      <div className="workspace-bar">
        <div className="workspace-status">
        <span className="workspace-progress" aria-live="polite">
          {progress ? (progress.total === null
            ? `${progress.completed} bước đã xong`
            : `${progress.completed}/${progress.total} bước`) : "Chưa bắt đầu"}
        </span>
        {progress && (progress.total === null
          ? <span className="workspace-hint">Tổng {progress.range.join("–")} bước</span>
          : <progress aria-label="Tiến độ workflow" value={progress.completed} max={progress.total} />)}
        </div>
        <div className="workspace-actions">
          {mobile && (
            <button type="button" className="button" aria-haspopup="dialog" onClick={() => {
              dialog.current?.showModal();
              setShowDiagram(true);
            }}>Xem sơ đồ</button>
          )}
          {session && <button type="button" className="button" onClick={restart}>Đặt lại</button>}
        </div>
      </div>
      {transitionError && <p className="workspace-warning" role="alert">Không thể cập nhật bước này. Hãy kiểm tra các mục bắt buộc và thử lại.</p>}
      {warning && !unsaved && <output className="workspace-warning">{warning}</output>}
      <output className="workspace-notice">{notice}</output>
      <div className="workspace-grid">
        {mobile ? (
          <dialog ref={dialog} aria-label="Sơ đồ quy trình" onClose={() => setShowDiagram(false)}>
            <div className="workspace-actions">
              <strong>Sơ đồ quy trình</strong>
              <button type="button" className="button" onClick={() => dialog.current?.close()}>Đóng sơ đồ</button>
            </div>
            {diagram}
          </dialog>
        ) : <div className="workspace-map">
          <button type="button" className="button skip-map" onClick={focusGuide}>Bỏ qua sơ đồ</button>
          {diagram}
        </div>}
        <div className="workspace-guide">
          {preview && (
            <div className="workspace-actions">
              <strong>Đang xem trước</strong>
              <button type="button" className="button" onClick={() => inspect(active ?? workflow.entryNode)}>
                {finished ? "Về kết quả" : session ? "Về bước đang làm" : "Về đầu quy trình"}
              </button>
            </div>
          )}
          {position >= 0 && kinds[node.type] && <p className="step-kind">Bước {position + (session ? 1 : 0)} · {kinds[node.type]}</p>}
          <h2 ref={heading} tabIndex={-1}>
            {node.type === "end" ? (finished && !preview ? "Hoàn thành workflow" : "Kết thúc quy trình") : node.label}
          </h2>
          {preview && <p className="workspace-hint">{canChangeDecision
            ? "Bạn có thể đổi lựa chọn trước đây; tiến độ sau lựa chọn có thể bị xóa."
            : session?.completedNodeIds.includes(node.id) ? "Bước này đã hoàn thành; nội dung và checklist chỉ để xem lại."
            : "Chỉ xem hướng dẫn; tiến độ không thay đổi."}</p>}
          {node.type === "start" && <p>Chọn một bước trên sơ đồ để đọc trước hướng dẫn, hoặc bắt đầu để làm từng bước.</p>}
          {node.type === "end" && finished && !preview && <>
            <p>Bạn đã xong {session.completedNodeIds.length} bước. Tiến độ vẫn được giữ trên trình duyệt này để bạn xem lại.</p>
            {outputs.length > 0 && <div className="completion-list">
              <h3>Kiểm tra bạn đã có</h3>
              <ul>{outputs.map(text => <li key={text}>{text}</li>)}</ul>
            </div>}
            {choices.length > 0 && <div className="completion-list">
              <h3>Lựa chọn của bạn</h3>
              <ul>{choices.map(text => <li key={text}>{text}</li>)}</ul>
            </div>}
            <div className="completion-links">
              {next && <a className="button primary" href={next.href}>Tiếp theo trong lộ trình: {next.title}</a>}
              <a className="button" href="/vi/my-workflows/">Workflow của tôi</a>
              {document.getElementById("related-workflows") && <a className="button" href="#related-workflows">Workflow liên quan</a>}
              <a className="button" href="/vi/explore/">Khám phá workflow khác</a>
            </div>
          </>}
          {!session && <>
            {preview && <p className="workspace-hint">Khi bắt đầu, workflow sẽ mở bước đầu tiên.</p>}
            <button type="button" className="button primary" onClick={restart}>
              {requiresReset ? "Đặt lại tiến độ" : "Bắt đầu workflow"}
            </button>
          </>}
          <Content key={node.id} blocks={content[node.id] ?? []} />
          {!!node.options?.length && (
            // biome-ignore lint/a11y/useSemanticElements: these are actions, not form fields
            <div className="choices" role="group" aria-label="Chọn nhánh">
              {node.options.map(option => {
                const target = outgoing(workflow, node.id).find(edge => edge.option === option.id)?.target;
                const hint = `choice-${option.id}`;
                return (
                  <button key={option.id} className="button choice" type="button"
                    aria-label={option.label} aria-describedby={hint}
                    aria-pressed={session?.decisions[node.id] === option.id}
                    disabled={!session || (preview && !session.completedNodeIds.includes(node.id))}
                    onClick={() => dispatch({ type: "choose", nodeId: node.id, optionId: option.id })}>
                    {option.label}
                    {target && <small id={hint}>Bước tiếp: {nodeOf(workflow, target).label}</small>}
                  </button>
                );
              })}
            </div>
          )}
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
            {(required.length > 0 || node.type === "checkpoint") && <output className="sr-only">{ready ? "Đã đủ điều kiện để hoàn thành bước này." : ""}</output>}
            {/* Stays focusable while locked, so its reason can be found by keyboard. */}
            <button type="button" className="button primary" aria-disabled={!ready}
              aria-describedby={ready ? undefined : "workflow-gate-help"}
              onClick={() => { if (ready) dispatch({ type: "complete", nodeId: node.id }); }}>Hoàn thành bước này</button>
          </>}
          {unsaved && session && <div className="workspace-unsaved" ref={unsavedBox}>
            <output>{warning}</output>
            {canRetry && !diverged && <button type="button" className="button" onClick={() => settle(retry)}>Thử lưu lại</button>}
            {diverged && <div className="completion-links">
              <button type="button" className="button" onClick={() => {
                if (window.confirm(diverged === "deleted" ? "Bỏ phần làm ở tab này?" : "Bỏ phần làm ở tab này và mở bản đã lưu?")) settle(useStored);
              }}>{diverged === "deleted" ? "Bỏ và bắt đầu lại" : "Dùng bản đã lưu"}</button>
              <button type="button" className="button" onClick={() => {
                if (diverged === "deleted" || window.confirm("Thay bản đã lưu bằng tiến độ của tab này?")) settle(keepMine);
              }}>Giữ bản ở tab này</button>
            </div>}
          </div>}
          {(previousStep || nextStep) && (
            <nav className="step-nav" aria-label="Xem các bước">
              {previousStep && <button type="button" className="button" onClick={() => inspect(previousStep.id)}>
                <span aria-hidden="true">← </span>Bước trước<small>{previousStep.label}</small>
              </button>}
              {nextStep && <button type="button" className="button step-next" onClick={() => inspect(nextStep.id)}>
                {session ? "Bước sau" : "Đọc trước"}<span aria-hidden="true"> →</span><small>{nextStep.label}</small>
              </button>}
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
