import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { applyImport, BackupError, createBackup, type ImportPlan, planImport } from "../lib/backup";
import type { DashboardWorkflow } from "../lib/bookmarks";
import { dataClient } from "../lib/data-client";
import { storedProgressIds } from "../lib/progress";

const failure = (error: unknown) => error instanceof BackupError ? error.message : "Không thể truy cập bộ nhớ trình duyệt. Chưa có gì thay đổi.";

/** Saving to a file and reading it back. Nothing leaves the browser. */
export default function BackupPanel({ workflows, unusable, unchecked, message, setMessage, onImported, children }: {
  workflows: readonly DashboardWorkflow[];
  /** Stored progress that the current library cannot use. */
  unusable: readonly string[];
  /** Stored progress whose workflow data has not loaded. */
  unchecked: number;
  /** Outcome of the latest action here or in children. */
  message: string;
  setMessage: (message: string) => void;
  onImported: () => void;
  children?: ReactNode;
}) {
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const review = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (plan) review.current?.focus(); }, [plan]);
  const titles = new Map(workflows.map(({ id, title }) => [id, title]));

  function download() {
    try {
      const backup = createBackup(storedProgressIds(localStorage), localStorage, new Date());
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([backup.text], { type: "application/json" }));
      link.download = `watlas-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      const outdated = unusable.filter(id => backup.ids.includes(id)).length;
      setMessage(`Đã tạo tệp với ${backup.sessions} tiến độ và ${backup.bookmarks} workflow đã lưu.${backup.skipped ? ` ${backup.skipped} mục bị hỏng không đưa vào được.` : ""}${outdated ? ` Có ${outdated} tiến độ không khớp với workflow hiện tại; tệp vẫn giữ nhưng có thể không nhập lại được.` : ""}${unchecked ? ` Chưa kiểm tra được ${unchecked} tiến độ vì dữ liệu workflow chưa tải được.` : ""}`);
    } catch (error) {
      setMessage(failure(error));
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    // The same file can be chosen again after a change.
    event.target.value = "";
    if (!chosen) return;
    setPlan(null);
    setBusy(true);
    setMessage("Đang kiểm tra tệp…");
    try {
      if (chosen.size > 20_000_000) throw new BackupError("Tệp quá lớn để là bản sao lưu của Watlas.");
      const next = await planImport(await chosen.text(), new Set(titles.keys()), localStorage, id => dataClient.execution(id));
      const unusable = next.rejected + next.unknown;
      if (next.added.length + next.conflicts.length + next.bookmarks.length) {
        setPlan(next);
        setMessage("");
      } else {
        setMessage(unusable ? `Không có gì để nhập: ${unusable} mục trong tệp không dùng được với thư viện hiện tại.` : "Trình duyệt này đã có đủ dữ liệu trong tệp.");
      }
    } catch (error) {
      setMessage(failure(error));
    }
    setBusy(false);
  }

  function finish(text: string) {
    setPlan(null);
    setMessage(text);
    heading.current?.focus();
  }

  function run(replace: boolean) {
    if (!plan) return;
    if (replace && !window.confirm(`Thay ${plan.conflicts.length} tiến độ hiện có bằng bản trong tệp? Không thể hoàn tác.`)) return;
    try {
      applyImport(plan, replace, localStorage);
      const count = plan.added.length + (replace ? plan.conflicts.length : 0);
      onImported();
      finish(`Đã nhập ${count} tiến độ và ${plan.bookmarks.length} workflow đã lưu.`);
    } catch (error) {
      finish(failure(error));
    }
  }

  return (
    <section className="backup" aria-labelledby="my-data">
      <h2 id="my-data" ref={heading} tabIndex={-1}>Dữ liệu của bạn</h2>
      <p>Tiến độ và danh sách đã lưu chỉ nằm trên trình duyệt này; xóa dữ liệu trang sẽ mất chúng. Tải tệp sao lưu để giữ lại hoặc chuyển sang thiết bị khác.</p>
      <div className="saved-actions">
        <button type="button" className="button" onClick={download}>Tải tệp sao lưu</button>
        <button type="button" className="button" disabled={busy} onClick={() => file.current?.click()}>Nhập từ tệp</button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Chọn tệp sao lưu" onChange={choose} />
      </div>
      <output>{message}</output>
      {plan && <div className="backup-plan">
        <h3 ref={review} tabIndex={-1}>Kiểm tra trước khi nhập</h3>
        <ul>
          {plan.added.length > 0 && <li>{plan.added.length} tiến độ mới</li>}
          {plan.bookmarks.length > 0 && <li>{plan.bookmarks.length} workflow đã lưu mới</li>}
          {plan.unchanged > 0 && <li>{plan.unchanged} tiến độ đã giống nhau</li>}
          {plan.conflicts.length > 0 && <li>{plan.conflicts.length} tiến độ khác với bản trên trình duyệt này: {plan.conflicts.map(({ id }) => titles.get(id)).join("; ")}</li>}
          {plan.rejected + plan.unknown > 0 && <li>{plan.rejected + plan.unknown} mục không dùng được với thư viện hiện tại, sẽ bị bỏ qua</li>}
        </ul>
        <div className="saved-actions">
          {plan.added.length + plan.bookmarks.length > 0 && <button type="button" className="button primary" onClick={() => run(false)}>{plan.conflicts.length ? "Chỉ nhập phần mới" : "Nhập"}</button>}
          {plan.conflicts.length > 0 && <button type="button" className="button" onClick={() => run(true)}>Nhập và thay bản hiện có</button>}
          <button type="button" className="button quiet" onClick={() => finish("Chưa có gì được nhập.")}>Hủy</button>
        </div>
      </div>}
      {children}
    </section>
  );
}
