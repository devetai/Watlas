import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { bookmarksChanged, type MyWorkflowsData, type WorkflowProgress, type DashboardWorkflow, readMyWorkflows, resetInvalidBookmarks, setBookmark } from "../lib/bookmarks";
import { claimedStatus, removeProgress, storedProgressIds } from "../lib/progress";
import { readRecent, sortByRecent } from "../lib/recent";
import { dataClient } from "../lib/data-client";
import { createGraphLoader } from "../lib/graph-loader";
import BackupPanel from "./BackupPanel";
import Bookmark from "./Bookmark";
import "./my-workflows.css";

const domains = { ai: "AI", development: "Development", "content-creation": "Content Creation" };
const url = (workflow: DashboardWorkflow) => `/vi/workflows/${workflow.id}/`;
const workspaceUrl = (workflow: DashboardWorkflow) => `${url(workflow)}#workflow-workspace`;

const unavailableStore = { getItem() { throw new Error("Storage unavailable"); } };

/** Progress whose numbers are still loading. The card already has its place, so
 * the list does not jump when they arrive. */
type Shown = WorkflowProgress & { loading?: boolean };

function WorkflowCard({ workflow, summary, progress, children }: {
  workflow: DashboardWorkflow; summary?: string; progress?: Shown; children?: ReactNode;
}) {
  const description = !progress ? summary : progress.loading ? "Đang tải tiến độ…"
    : progress.status === "completed" ? `Đã hoàn thành workflow · ${progress.completed} bước`
      : progress.total === null ? `${progress.completed} bước đã xong`
        : `${progress.completed}/${progress.total} bước`;
  return (
    <li className="saved-row" data-loading={progress?.loading ? "" : undefined}>
      <div>
        <p className="metadata"><strong data-domain={workflow.domain}>{domains[workflow.domain]}</strong>
          <span>{workflow.estimatedMinutes} phút</span></p>
        <h3><a href={url(workflow)}>{workflow.title}</a></h3>
        {description && <p>{description}</p>}
        {progress?.loading && progress.status === "in-progress" && <progress className="saved-progress" aria-hidden="true" value={0} />}
        {progress?.status === "in-progress" && progress.total !== null &&
          <progress className="saved-progress" aria-label={`Tiến độ: ${workflow.title}`} value={progress.completed} max={progress.total} />}
      </div>
      {children}
    </li>
  );
}

// Reads storage at once, then again as each needed graph arrives.
function useMyWorkflows(workflows: DashboardWorkflow[], beforeUpdate: () => void) {
  const [data, setData] = useState<(MyWorkflowsData & { inProgress: Shown[]; completed: Shown[]; retrying: boolean; retried: boolean }) | null>(null);
  const [attempt, setAttempt] = useState(0);
  const actions = useRef({ sync() {}, retry() {} });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retried = false;
    // Replaying every session once per response would be quadratic: collect
    // responses that arrive within the same frame.
    const loader = createGraphLoader(dataClient.execution, () => { timer ??= setTimeout(sync, 16); });
    const read = () => {
      try {
        const next = readMyWorkflows(workflows, window.localStorage, loader.graphs);
        const recent = readRecent(window.localStorage);
        const waiting = next.pending.flatMap((workflow): Shown[] => {
          const status = claimedStatus(workflow.id, window.localStorage);
          return status ? [{ workflow, status, completed: 0, total: null, range: [0, 0], loading: true }] : [];
        });
        const newest = (items: Shown[], status: Shown["status"]) =>
          sortByRecent([...items, ...waiting.filter(item => item.status === status)], item => item.workflow.id, recent);
        return { ...next, inProgress: newest(next.inProgress, "in-progress"), completed: newest(next.completed, "completed") };
      }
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

const verbs = { "in-progress": "Tiếp tục", completed: "Xem lại" };

function OpenLink({ workflow, status, primary }: { workflow: DashboardWorkflow; status?: WorkflowProgress["status"]; primary?: boolean }) {
  const verb = status ? verbs[status] : "Mở";
  return <a className={primary ? "button primary" : "button"} href={status ? workspaceUrl(workflow) : url(workflow)} aria-label={`${verb} workflow: ${workflow.title}`}>{verb}</a>;
}

export default function MyWorkflows({ workflows }: { workflows: DashboardWorkflow[] }) {
  const [resetError, setResetError] = useState<string | null>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const completedHeading = useRef<HTMLHeadingElement>(null);
  const [removed, setRemoved] = useState<DashboardWorkflow | null>(null);
  const [message, setMessage] = useState("");
  const [dataMessage, setDataMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const progressHeading = useRef<HTMLHeadingElement>(null);
  const attentionHeading = useRef<HTMLHeadingElement>(null);
  const attentionShown = useRef(0);
  const unavailableHeading = useRef<HTMLHeadingElement>(null);
  const unavailableShown = useRef(0);
  const unavailableSection = useRef<HTMLElement>(null);
  const hadFocus = useRef(false);
  const beforeUpdate = useCallback(() => {
    const { activeElement } = document;
    hadFocus.current ||= !!activeElement && (!!unavailableSection.current?.contains(activeElement) || !!activeElement.closest("[data-loading]"));
  }, []);
  const { data, attempt, actions } = useMyWorkflows(workflows, beforeUpdate);
  const summaries = useSummaries(Boolean(data && data.saved.length + data.needsAttention.length + data.dataUnavailable.length), attempt);

  // An answer can remove the focused button or card: continue at the progress it
  // revealed, or at the problem it uncovered.
  useEffect(() => {
    const attention = data?.needsAttention.length ?? 0;
    const unavailable = data?.dataUnavailable.length ?? 0;
    if (hadFocus.current && document.activeElement === document.body) {
      (attention > attentionShown.current ? attentionHeading
        : unavailable > unavailableShown.current ? unavailableHeading : progressHeading).current?.focus();
    }
    attentionShown.current = attention;
    unavailableShown.current = unavailable;
    hadFocus.current = false;
  }, [data]);

  function forget({ workflow, status }: WorkflowProgress) {
    if (!window.confirm(`Xóa tiến độ của “${workflow.title}” trên trình duyệt này? Không thể hoàn tác. Danh sách đã lưu không thay đổi.`)) return;
    try {
      removeProgress(workflow.id, window.localStorage);
      setMessage(`Đã xóa tiến độ: ${workflow.title}`);
    } catch {
      setMessage("Không thể xóa tiến độ. Dữ liệu được giữ nguyên.");
    }
    actions.current.sync();
    requestAnimationFrame(() => (status === "completed" ? completedHeading : progressHeading).current?.focus());
  }

  function undoRemove() {
    if (!removed) return;
    try {
      const result = setBookmark(window.localStorage, removed.id, true);
      setResetError(result.error);
      if (!result.error) setRemoved(null);
      window.dispatchEvent(new Event(bookmarksChanged));
    } catch {
      setResetError("Không thể truy cập bộ nhớ trình duyệt.");
    }
    savedHeading.current?.focus();
  }

  async function forgetUnknown(ids: string[], button: HTMLElement) {
    if (checking) return;
    if (!window.confirm(`Xóa tiến độ của ${ids.length} workflow không có trong thư viện (${ids.join(", ")})? Nếu workflow chỉ tạm gỡ, tiến độ này sẽ dùng lại được. Xóa thì không thể hoàn tác.`)) return;
    setChecking(true);
    setDataMessage("Đang kiểm tra thư viện hiện tại…");
    try {
      // This page may be older than the library: a workflow published since then is not gone.
      const gone = await Promise.all(ids.map(id => dataClient.isRemoved(id)));
      if (gone.includes(false)) {
        setDataMessage("Thư viện vừa có thay đổi nên chưa xóa gì. Hãy tải lại trang để xem danh sách mới.");
      } else {
        for (const id of ids) removeProgress(id, window.localStorage);
        setDataMessage(`Đã xóa ${ids.length} tiến độ không còn dùng được.`);
        // The button goes away; focus follows only if the reader has not moved on.
        if (document.activeElement === button || document.activeElement === document.body) document.getElementById("my-data")?.focus();
      }
    } catch {
      setDataMessage("Chưa kiểm tra được thư viện hiện tại nên chưa xóa gì. Hãy thử lại.");
    }
    setChecking(false);
    actions.current.sync();
  }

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
  const states = new Map([...data.inProgress, ...data.completed].map(item => [item.workflow.id, item]));
  let unknown: string[] = [];
  try {
    const known = new Set(workflows.map(({ id }) => id));
    unknown = storedProgressIds(window.localStorage).filter(id => !known.has(id));
  } catch { /* Reported by progressUnavailable. */ }
  return (
    <div className="my-workflows">
      {/* While loading, the cards say so themselves; a visible line would push them down. */}
      <output className={pending && !message ? "sr-only" : "saved-status"}>{pending && message ? message : status || message}</output>
      {data.inProgress.length + data.saved.length + data.completed.length > 3 && <nav className="saved-jump" aria-label="Trong trang này">
        <a href="#my-in-progress">Đang thực hiện</a><a href="#my-saved">Đã lưu</a><a href="#my-completed">Đã hoàn thành</a><a href="#my-data">Dữ liệu của bạn</a>
      </nav>}
      {data.progressUnavailable && <output className="saved-warning">Không thể đọc một hoặc nhiều tiến độ từ trình duyệt. Danh sách tiến độ có thể chưa đầy đủ.</output>}
      {data.needsAttention.length > 0 && <section aria-labelledby="my-attention">
        <h2 tabIndex={-1} ref={attentionHeading} id="my-attention">Tiến độ cần kiểm tra</h2>
        <output className="saved-warning">Tiến độ đã lưu của các workflow bên dưới bị lỗi hoặc không tương thích. Dữ liệu được giữ nguyên; chỉ đặt lại khi bạn xác nhận trong workflow.</output>
        <ul className="saved-list">{data.needsAttention.map(workflow => (
          <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="button" href={workspaceUrl(workflow)} aria-label={`Kiểm tra workflow: ${workflow.title}`}>Kiểm tra</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      {data.dataUnavailable.length > 0 && <section ref={unavailableSection} aria-labelledby="my-unavailable">
        <h2 tabIndex={-1} ref={unavailableHeading} id="my-unavailable">Chưa tải được dữ liệu workflow</h2>
        <output className="saved-warning">Chưa thể hiển thị tiến độ của các workflow bên dưới. Tiến độ của bạn vẫn được giữ nguyên trên trình duyệt này.</output>
        <button className="button" type="button" aria-disabled={data.retrying} onClick={() => { if (!data.retrying) actions.current.retry(); }}>Thử lại</button>
        <ul className="saved-list">{data.dataUnavailable.map(workflow => (
          <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="button" href={workspaceUrl(workflow)} aria-label={`Mở workflow: ${workflow.title}`}>Mở workflow</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      <section aria-labelledby="my-in-progress">
        <h2 tabIndex={-1} ref={progressHeading} id="my-in-progress">Đang thực hiện{!incomplete && <span> ({data.inProgress.length})</span>}</h2>
        {data.inProgress.length ? (
          <ul className="saved-list">{data.inProgress.map((item, index) => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow}
              progress={item}>
              <div className="saved-actions">
                <OpenLink workflow={item.workflow} status={item.status} primary={index === 0} />
                <button type="button" className="button quiet" aria-label={`Xóa tiến độ: ${item.workflow.title}`} onClick={() => forget(item)}>Xóa tiến độ</button>
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? "Đang tải tiến độ…" : incomplete ? "Chưa đọc được tiến độ đang thực hiện." : "Bạn chưa có workflow đang thực hiện."}</p>}
      </section>
      <section aria-labelledby="my-saved">
        <h2 tabIndex={-1} ref={savedHeading} id="my-saved">Đã lưu{data.bookmarks.status === "ready" && <span> ({data.saved.length})</span>}</h2>
        {data.bookmarks.warning && <output className="saved-warning">{data.bookmarks.warning}</output>}
        {removed && !data.saved.some(({ id }) => id === removed.id) && <div className="saved-undo">
          <output>Đã bỏ lưu: {removed.title}</output>
          <button type="button" className="button" onClick={undoRemove}>Hoàn tác</button>
        </div>}
        {resetError && <output className="saved-warning">{resetError}</output>}
        {data.bookmarks.status === "invalid" && <button className="button" type="button" onClick={reset}>Đặt lại danh sách đã lưu</button>}
        {data.unavailableBookmarkCount > 0 && <output className="saved-warning">
          {data.unavailableBookmarkCount} workflow đã lưu không còn có trong thư viện hiện tại. Mã đã lưu vẫn được giữ nguyên.
        </output>}
        {data.saved.length > 0 ? (
          <ul className="saved-list">{data.saved.map(workflow => (
            <WorkflowCard key={workflow.id} workflow={workflow} summary={summaries?.get(workflow.id)} progress={states.get(workflow.id)}>
              <div className="saved-actions">
                <OpenLink workflow={workflow} status={states.get(workflow.id)?.status} />
                <Bookmark workflowId={workflow.id} title={workflow.title} onRemoved={() => {
                  setRemoved(workflow);
                  requestAnimationFrame(() => savedHeading.current?.focus());
                }} />
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : data.bookmarks.status === "ready" && <p className="saved-empty">Chọn “Lưu workflow” trên một workflow để tìm lại ở đây.</p>}
      </section>
      <section aria-labelledby="my-completed">
        <h2 tabIndex={-1} ref={completedHeading} id="my-completed">Đã hoàn thành{!incomplete && <span> ({data.completed.length})</span>}</h2>
        {data.completed.length ? (
          <ul className="saved-list">{data.completed.map(item => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow} progress={item}>
              <div className="saved-actions">
                <OpenLink workflow={item.workflow} status={item.status} />
                <button type="button" className="button quiet" aria-label={`Xóa tiến độ: ${item.workflow.title}`} onClick={() => forget(item)}>Xóa tiến độ</button>
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? "Đang tải tiến độ…" : incomplete ? "Chưa đọc được tiến độ đã hoàn thành." : "Bạn chưa hoàn thành workflow nào."}</p>}
      </section>
      <BackupPanel workflows={workflows} unusable={[...data.needsAttention.map(({ id }) => id), ...unknown]} unchecked={data.pending.length + data.dataUnavailable.length} message={dataMessage} setMessage={setDataMessage} onImported={() => {
        actions.current.sync();
        window.dispatchEvent(new Event(bookmarksChanged));
      }}>
        {unknown.length > 0 && <p>{unknown.length} tiến độ thuộc workflow hiện không có trong thư viện, có thể chỉ là tạm thời. <button type="button" className="button" aria-disabled={checking} onClick={event => { void forgetUnknown(unknown, event.currentTarget); }}>Xóa tiến độ cũ</button></p>}
      </BackupPanel>
    </div>
  );
}
