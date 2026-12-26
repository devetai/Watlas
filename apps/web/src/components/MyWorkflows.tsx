import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { bookmarksChanged, type MyWorkflowsData, type WorkflowProgress, type DashboardWorkflow, readMyWorkflows, resetInvalidBookmarks } from "../lib/bookmarks";
import { dataClient } from "../lib/data-client";
import { createGraphLoader } from "../lib/graph-loader";
import Bookmark from "./Bookmark";
import "./my-workflows.css";

const domains = { ai: "AI", development: "Development", "content-creation": "Content Creation" };
const url = (workflow: DashboardWorkflow) => `/vi/workflows/${workflow.id}/`;
const workspaceUrl = (workflow: DashboardWorkflow) => `${url(workflow)}#workflow-workspace`;

const unavailableStore = { getItem() { throw new Error("Storage unavailable"); } };

function WorkflowCard({ workflow, summary, progress, children }: {
  workflow: DashboardWorkflow; summary?: string; progress?: WorkflowProgress; children?: ReactNode;
}) {
  const description = !progress ? summary
    : progress.status === "completed" ? "Đã hoàn thành workflow"
      : progress.total === null ? `${progress.completed} bước đã xong`
        : `${progress.completed}/${progress.total} bước`;
  return (
    <li className="saved-row">
      <div>
        <p className="metadata"><strong data-domain={workflow.domain}>{domains[workflow.domain]}</strong>
          <span>{workflow.estimatedMinutes} phút</span></p>
        <h3><a href={url(workflow)}>{workflow.title}</a></h3>
        {description && <p>{description}</p>}
        {progress?.status === "in-progress" && progress.total !== null &&
          <progress className="saved-progress" aria-label={`Tiến độ: ${workflow.title}`} value={progress.completed} max={progress.total} />}
      </div>
      {children}
    </li>
  );
}

// Reads storage at once, then again as each needed graph arrives.
function useMyWorkflows(workflows: DashboardWorkflow[], beforeUpdate: () => void) {
  const [data, setData] = useState<(MyWorkflowsData & { retrying: boolean; retried: boolean }) | null>(null);
  const [attempt, setAttempt] = useState(0);
  const actions = useRef({ sync() {}, retry() {} });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retried = false;
    // Replaying every session once per response would be quadratic: collect
    // responses that arrive within the same frame.
    const loader = createGraphLoader(dataClient.execution, () => { timer ??= setTimeout(sync, 16); });
    const read = () => {
      try { return readMyWorkflows(workflows, window.localStorage, loader.graphs); }
      catch { return readMyWorkflows(workflows, unavailableStore, loader.graphs); }
    };
    function sync() {
      clearTimeout(timer);
      timer = undefined;
      const next = read();
      loader.want([...next.pending, ...next.dataUnavailable].map(workflow => workflow.id));
      if (!next.dataUnavailable.length) retried = false;
      beforeUpdate();
      setData({ ...next, retrying: loader.retrying, retried });
    }
    const retry = () => {
      retried = loader.retry() || retried;
      setAttempt(value => value + 1);
      sync();
    };
    actions.current = { sync, retry };
    sync();
    window.addEventListener(bookmarksChanged, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("online", retry);
    return () => {
      clearTimeout(timer);
      loader.dispose();
      window.removeEventListener(bookmarksChanged, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("online", retry);
    };
  }, [workflows, beforeUpdate]);

  return { data, attempt, actions };
}

// Summaries are optional decoration: a failure only leaves them out.
function useSummaries(needed: boolean, attempt: number) {
  const [summaries, setSummaries] = useState<ReadonlyMap<string, string> | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt requests a failed catalog again
  useEffect(() => {
    if (!needed || summaries) return;
    let active = true;
    dataClient.catalog().then(catalog => {
      if (active) setSummaries(new Map(catalog.workflows.map(({ id, summary }) => [id, summary])));
    }, () => {});
    return () => { active = false; };
  }, [needed, summaries, attempt]);
  return summaries;
}

export default function MyWorkflows({ workflows }: { workflows: DashboardWorkflow[] }) {
  const [resetError, setResetError] = useState<string | null>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const progressHeading = useRef<HTMLHeadingElement>(null);
  const attentionHeading = useRef<HTMLHeadingElement>(null);
  const attentionShown = useRef(0);
  const unavailableSection = useRef<HTMLElement>(null);
  const hadFocus = useRef(false);
  const beforeUpdate = useCallback(() => {
    hadFocus.current ||= unavailableSection.current?.contains(document.activeElement) ?? false;
  }, []);
  const { data, attempt, actions } = useMyWorkflows(workflows, beforeUpdate);
  const summaries = useSummaries(Boolean(data && data.saved.length + data.needsAttention.length + data.dataUnavailable.length), attempt);

  // A successful retry removes the focused button (or card): continue at the
  // progress it revealed, or at the problem it uncovered.
  useEffect(() => {
    const attention = data?.needsAttention.length ?? 0;
    if (hadFocus.current && document.activeElement === document.body) {
      (attention > attentionShown.current ? attentionHeading : progressHeading).current?.focus();
    }
    attentionShown.current = attention;
    hadFocus.current = false;
  }, [data]);

  function reset() {
    if (!window.confirm("Đặt lại toàn bộ danh sách workflow đã lưu bị lỗi? Tiến độ workflow sẽ không bị thay đổi.")) return;
    try {
      const result = resetInvalidBookmarks(window.localStorage);
      setResetError(result.error);
      window.dispatchEvent(new Event(bookmarksChanged));
      if (!result.error) requestAnimationFrame(() => savedHeading.current?.focus());
    } catch {
      setResetError("Không thể truy cập bộ nhớ trình duyệt.");
      actions.current.sync();
    }
  }

  if (!data) return <output className="saved-loading">Đang đọc dữ liệu trên trình duyệt…</output>;
  const pending = data.pending.length > 0;
  const incomplete = pending || data.dataUnavailable.length > 0 || data.progressUnavailable;
  const status = pending ? "Đang tải dữ liệu để đọc tiến độ đã lưu…"
    : data.retrying ? "Đang tải lại dữ liệu workflow…"
      : data.retried ? "Vẫn chưa tải được dữ liệu workflow. Hãy kiểm tra kết nối rồi thử lại."
        : "";
  return (
    <div className="my-workflows">
      <output className="saved-status">{status}</output>
      {data.progressUnavailable && <output className="saved-warning">Không thể đọc một hoặc nhiều tiến độ từ trình duyệt. Danh sách tiến độ có thể chưa đầy đủ.</output>}
      {data.needsAttention.length > 0 && <section aria-labelledby="my-attention">
        <h2 tabIndex={-1} ref={attentionHeading} id="my-attention">Tiến độ cần kiểm tra</h2>
        <output className="saved-warning">Tiến độ đã lưu của các workflow bên dưới bị lỗi hoặc không tương thích. Dữ liệu được giữ nguyên; chỉ đặt lại khi bạn xác nhận trong workflow.</output>
        <ul className="saved-list">{data.needsAttention.map(workflow => (
          <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="saved-action" href={workspaceUrl(workflow)} aria-label={`Kiểm tra workflow: ${workflow.title}`}>Kiểm tra</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      {data.dataUnavailable.length > 0 && <section ref={unavailableSection} aria-labelledby="my-unavailable">
        <h2 id="my-unavailable">Chưa tải được dữ liệu workflow</h2>
        <output className="saved-warning">Chưa thể hiển thị tiến độ của các workflow bên dưới. Tiến độ của bạn vẫn được giữ nguyên trên trình duyệt này.</output>
        <button className="saved-action" type="button" aria-disabled={data.retrying} onClick={() => { if (!data.retrying) actions.current.retry(); }}>Thử lại</button>
        <ul className="saved-list">{data.dataUnavailable.map(workflow => (
          <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="saved-action" href={workspaceUrl(workflow)} aria-label={`Mở workflow: ${workflow.title}`}>Mở workflow</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      <section aria-labelledby="my-in-progress">
        <h2 tabIndex={-1} ref={progressHeading} id="my-in-progress">Đang thực hiện{!incomplete && <span> ({data.inProgress.length})</span>}</h2>
        {data.inProgress.length ? (
          <ul className="saved-list">{data.inProgress.map(item => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow}
              progress={item}>
              <a className="saved-action" href={workspaceUrl(item.workflow)} aria-label={`Tiếp tục workflow: ${item.workflow.title}`}>Tiếp tục</a>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? "Đang tải tiến độ…" : incomplete ? "Chưa đọc được tiến độ đang thực hiện." : "Bạn chưa có workflow đang thực hiện."}</p>}
      </section>
      <section aria-labelledby="my-saved">
        <h2 tabIndex={-1} ref={savedHeading} id="my-saved">Đã lưu{data.bookmarks.status === "ready" && <span> ({data.saved.length})</span>}</h2>
        {data.bookmarks.warning && <output className="saved-warning">{data.bookmarks.warning}</output>}
        {resetError && <output className="saved-warning">{resetError}</output>}
        {data.bookmarks.status === "invalid" && <button className="saved-action" type="button" onClick={reset}>Đặt lại danh sách đã lưu</button>}
        {data.unavailableBookmarkCount > 0 && <output className="saved-warning">
          {data.unavailableBookmarkCount} workflow đã lưu không còn có trong thư viện hiện tại. Mã đã lưu vẫn được giữ nguyên.
        </output>}
        {data.saved.length > 0 ? (
          <ul className="saved-list">{data.saved.map(workflow => (
            <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)}>
              <Bookmark workflowId={workflow.id} title={workflow.title} onRemoved={() => requestAnimationFrame(() => savedHeading.current?.focus())} />
            </WorkflowCard>
          ))}</ul>
        ) : data.bookmarks.status === "ready" && <p className="saved-empty">Chọn “Lưu workflow” trên một workflow để tìm lại ở đây.</p>}
      </section>
      <section aria-labelledby="my-completed">
        <h2 id="my-completed">Đã hoàn thành{!incomplete && <span> ({data.completed.length})</span>}</h2>
        {data.completed.length ? (
          <ul className="saved-list">{data.completed.map(item => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow} progress={item}>
              <a className="saved-action" href={workspaceUrl(item.workflow)} aria-label={`Xem lại workflow: ${item.workflow.title}`}>Xem lại</a>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? "Đang tải tiến độ…" : incomplete ? "Chưa đọc được tiến độ đã hoàn thành." : "Bạn chưa hoàn thành workflow nào."}</p>}
      </section>
    </div>
  );
}
