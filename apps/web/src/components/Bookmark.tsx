import { useEffect, useState } from "react";
import { bookmarksChanged, bookmarksKey, type BookmarkRead, readBookmarks, setBookmark, unavailableBookmarks } from "../lib/bookmarks";
import { controlTexts } from "../i18n/controls";
import { type Locale, localePath } from "../i18n/locale";
import "./bookmark.css";

type Props = { locale: Locale; workflowId: string; title?: string; onRemoved?: () => void };

export default function Bookmark({ locale, workflowId, title, onRemoved }: Props) {
  const text = controlTexts[locale];
  const [state, setState] = useState<BookmarkRead | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      try { setState(readBookmarks(window.localStorage, locale)); }
      catch { setState(unavailableBookmarks(locale)); }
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
  }, [locale]);

  // Keeps its place while the browser is asked, so that nothing below moves.
  const saved = state?.status === "ready" && state.ids.includes(workflowId);

  const label = saved ? text.unsave : text.save;

  function toggle() {
    try {
      const result = setBookmark(window.localStorage, workflowId, !saved, locale);
      setState(result.data);
      setError(result.error);
      if (!result.error) {
        if (saved) onRemoved?.();
        window.dispatchEvent(new Event(bookmarksChanged));
      }
    } catch {
      setState(unavailableBookmarks(locale));
    }
  }

  return (
    <div className="bookmark">
      <button type="button" className="button" aria-label={title && `${label}: ${title}`}
        disabled={state?.status !== "ready"} onClick={toggle}>
        {label}
      </button>
      <output className="bookmark-status">{saved && text.saved}</output>
      {(error || state?.warning) && <output className="saved-warning">{state?.warning ?? error}
        {state?.status === "invalid" && <> <a href={localePath(locale, "my-workflows/")}>{text.manage}</a></>}
      </output>}
    </div>
  );
}
