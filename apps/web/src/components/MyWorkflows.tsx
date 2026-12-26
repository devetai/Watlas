import { type ReactNode, useEffect, useRef, useState } from "react";
import { bookmarksChanged, type MyWorkflowsData, type WorkflowProgress, type DashboardWorkflow, readMyWorkflows, resetInvalidBookmarks } from "../lib/bookmarks";
import Bookmark from "./Bookmark";
import "./my-workflows.css";

const domains = { ai: "AI", development: "Development", "content-creation": "Content Creation" };
const url = (workflow: DashboardWorkflow) => `/vi/workflows/${workflow.id}/`;
const workspaceUrl = (workflow: DashboardWorkflow) => `${url(workflow)}#workflow-workspace`;

function WorkflowCard({ workflow, progress, children }: {
  workflow: DashboardWorkflow; progress?: WorkflowProgress; children?: ReactNode;
}) {
  return (
    <li className="saved-row">
      <div>
        <p className="metadata"><strong data-domain={workflow.domain}>{domains[workflow.domain]}</strong>
          <span>{workflow.estimatedMinutes} phút</span></p>
        <h3><a href={url(workflow)}>{workflow.title}</a></h3>
        <p>{progress
          ? progress.status === "completed"
            ? "Đã hoàn thành workflow"
            : progress.total === null
              ? `${progress.completed} bước đã xong`
              : `${progress.completed}/${progress.total} bước`
          : workflow.summary}</p>
        {progress?.status === "in-progress" && progress.total !== null &&
          <progress className="saved-progress" aria-label={`Tiến độ: ${workflow.title}`} value={progress.completed} max={progress.total} />}
      </div>
      {children}
    </li>
  );
}

export default function MyWorkflows({ workflows }: { workflows: DashboardWorkflow[] }) {
  const [data, setData] = useState<MyWorkflowsData | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const unavailableStore = { getItem() { throw new Error("Storage unavailable"); } };

  useEffect(() => {
    const sync = () => {
      try { setData(readMyWorkflows(workflows, window.localStorage)); }
      catch { setData(readMyWorkflows(workflows, { getItem() { throw new Error("Storage unavailable"); } })); }
    };
    sync();
    window.addEventListener(bookmarksChanged, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener(bookmarksChanged, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [workflows]);

  function reset() {
    if (!window.confirm("Đặt lại toàn bộ danh sách workflow đã lưu bị lỗi? Tiến độ workflow sẽ không bị thay đổi.")) return;
    try {
      const result = resetInvalidBookmarks(window.localStorage);
      setResetError(result.error);
      window.dispatchEvent(new Event(bookmarksChanged));
      if (!result.error) requestAnimationFrame(() => savedHeading.current?.focus());
    } catch {
      setResetError("Không thể truy cập bộ nhớ trình duyệt.");
      setData(readMyWorkflows(workflows, unavailableStore));
    }
  }

  if (!data) return <output className="saved-loading">Đang đọc dữ liệu trên trình duyệt…</output>;
  return (
    <div className="my-workflows">
      {data.progressUnavailable && <output className="saved-warning">Không thể đọc một hoặc nhiều tiến độ từ trình duyệt. Danh sách tiến độ có thể chưa đầy đủ.</output>}
      {data.needsAttention.length > 0 && <section aria-labelledby="my-attention">
        <h2 id="my-attention">Tiến độ cần kiểm tra</h2>
        <output className="saved-warning">Tiến độ đã lưu của các workflow bên dưới bị lỗi hoặc không tương thích. Dữ liệu được giữ nguyên; chỉ đặt lại khi bạn xác nhận trong workflow.</output>
        <ul className="saved-list">{data.needsAttention.map(workflow => (
          <WorkflowCard key={workflow.id} workflow={workflow}>
            <a className="saved-action" href={workspaceUrl(workflow)} aria-label={`Kiểm tra workflow: ${workflow.title}`}>Kiểm tra</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      <section aria-labelledby="my-in-progress">
        <h2 id="my-in-progress">Đang thực hiện{!data.progressUnavailable && <span> ({data.inProgress.length})</span>}</h2>
        {data.inProgress.length ? (
          <ul className="saved-list">{data.inProgress.map(item => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow}
              progress={item}>
              <a className="saved-action" href={workspaceUrl(item.workflow)} aria-label={`Tiếp tục workflow: ${item.workflow.title}`}>Tiếp tục</a>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{data.progressUnavailable ? "Chưa đọc được tiến độ đang thực hiện." : "Bạn chưa có workflow đang thực hiện."}</p>}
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
            <WorkflowCard key={workflow.id} workflow={workflow}>
              <Bookmark workflowId={workflow.id} title={workflow.title} onRemoved={() => requestAnimationFrame(() => savedHeading.current?.focus())} />
            </WorkflowCard>
          ))}</ul>
        ) : data.bookmarks.status === "ready" && <p className="saved-empty">Chọn “Lưu workflow” trên một workflow để tìm lại ở đây.</p>}
      </section>
      <section aria-labelledby="my-completed">
        <h2 id="my-completed">Đã hoàn thành{!data.progressUnavailable && <span> ({data.completed.length})</span>}</h2>
        {data.completed.length ? (
          <ul className="saved-list">{data.completed.map(item => (
            <WorkflowCard key={item.workflow.id} workflow={item.workflow} progress={item}>
              <a className="saved-action" href={workspaceUrl(item.workflow)} aria-label={`Xem lại workflow: ${item.workflow.title}`}>Xem lại</a>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{data.progressUnavailable ? "Chưa đọc được tiến độ đã hoàn thành." : "Bạn chưa hoàn thành workflow nào."}</p>}
      </section>
    </div>
  );
}
