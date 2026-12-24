import { useEffect, useState } from "react";
import { bookmarksChanged, bookmarksKey, type BookmarkRead, readBookmarks, setBookmark, unavailableBookmarks } from "../lib/bookmarks";
import "./my-workflows.css";

type Props = { workflowId: string; title?: string; onRemoved?: () => void };

export default function Bookmark({ workflowId, title, onRemoved }: Props) {
  const [state, setState] = useState<BookmarkRead | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      try { setState(readBookmarks(window.localStorage)); }
      catch { setState(unavailableBookmarks()); }
    };
    const storage = (event: StorageEvent) => {
      if (event.key === bookmarksKey || event.key === null) sync();
    };
    sync();
    window.addEventListener(bookmarksChanged, sync);
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener(bookmarksChanged, sync);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  if (!state) return null;
  const saved = state.status === "ready" && state.ids.includes(workflowId);

  function toggle() {
    try {
      const result = setBookmark(window.localStorage, workflowId, !saved);
      setState(result.data);
      setError(result.error);
      if (!result.error) {
        if (saved) onRemoved?.();
        window.dispatchEvent(new Event(bookmarksChanged));
      }
    } catch {
      setState(unavailableBookmarks());
    }
  }

  return (
    <div className="bookmark">
      <button type="button" aria-pressed={saved} aria-label={title ? `Lưu workflow: ${title}` : "Lưu workflow"}
        disabled={state.status !== "ready"} onClick={toggle}>
        Lưu workflow
      </button>
      {saved && <span className="bookmark-status" aria-hidden="true">Đã lưu</span>}
      {(error || state.warning) && <output className="saved-warning">{state.warning ?? error}
        {state.status === "invalid" && <> <a href="/vi/my-workflows/">Quản lý danh sách đã lưu</a></>}
      </output>}
    </div>
  );
}
