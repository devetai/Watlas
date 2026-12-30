import { useEffect, useState } from "react";
import type { Locale } from "../../i18n/locale";
import { bookmarksChanged, bookmarksKey, type BookmarkRead, readBookmarks, setBookmark, unavailableBookmarks } from "../../lib/bookmark-list";

/** The saved list for several save buttons at once. It follows other tabs and other buttons of the page. */
export function useBookmarks(locale: Locale) {
  const [list, setList] = useState<BookmarkRead | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => {
      try { setList(readBookmarks(localStorage, locale)); }
      catch { setList(unavailableBookmarks(locale)); }
    };
    const storage = (event: StorageEvent) => { if (event.key === bookmarksKey || event.key === null) sync(); };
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

  function save(id: string, saved: boolean) {
    try {
      const result = setBookmark(localStorage, id, saved, locale);
      setList(result.data);
      setError(result.error);
      if (!result.error) window.dispatchEvent(new Event(bookmarksChanged));
    } catch { setList(unavailableBookmarks(locale)); }
  }

  return { ready: list !== null, ids: list?.ids ?? [], damaged: list?.status === "invalid", warning: list?.warning ?? error, locked: list !== null && list.status !== "ready", save };
}
