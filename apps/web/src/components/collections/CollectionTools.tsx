import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { Button } from "@watlas/design-system/primitives/button";
import { Notice } from "@watlas/design-system/primitives/notice";
import { TextField } from "@watlas/design-system/primitives/text-field";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { controlTexts } from "../../i18n/controls";
import { type Locale, localePath } from "../../i18n/locale";
import { useBookmarks } from "../useBookmarks";

type Place = { id: string; title: string; element: Element };

/**
 * What a script adds to the page of a collection: copying its address, and a save button for each workflow. The list itself is plain HTML with
 * an empty place at each workflow, so the page needs one island and no list of its workflows a second time.
 */
export default function CollectionTools({ locale }: { locale: Locale }) {
  const text = controlTexts[locale];
  const bookmarks = useBookmarks(locale);
  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [url, setUrl] = useState("");
  // An object, so that a second failure is a change too and selects the address again.
  const [attempt, setAttempt] = useState<{ result?: "copied" | "failed" }>({});
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setUrl(location.origin + location.pathname);
    setPlaces([...document.querySelectorAll<HTMLElement>("[data-save]:not(article)")].map(element => ({
      element, id: element.dataset.save ?? "", title: element.closest("article")?.querySelector("a")?.textContent ?? "",
    })));
  }, []);
  useEffect(() => { if (attempt.result === "failed") field.current?.select(); }, [attempt]);

  async function copy() {
    // Emptied first, so that a repeated copy is announced again.
    setAttempt({});
    try {
      await navigator.clipboard.writeText(url);
      setAttempt({ result: "copied" });
    } catch { setAttempt({ result: "failed" }); }
  }

  return (
    <div className="collection-tools">
      <Button look="text" icon="link" busy={!url} onClick={copy}>{text.copyLink}</Button>
      <output>{attempt.result === "copied" && text.copied}{attempt.result === "failed" && text.copyFailed}</output>
      {attempt.result === "failed" && <TextField ref={field} label={text.address} readOnly value={url} />}
      <output id="collection-saved">
        {bookmarks.warning && (
          <Notice kind="warning" onGround actions={bookmarks.damaged && <a href={localePath(locale, "my-workflows/")}>{text.manage}</a>}>{bookmarks.warning}</Notice>
        )}
      </output>
      {places.map(({ id, title, element }) => createPortal(
        <BookmarkButton
          label={`${text.save}: ${title}`}
          saved={bookmarks.ids.includes(id)}
          busy={!bookmarks.ready}
          lockedBy={bookmarks.locked ? "collection-saved" : undefined}
          onToggle={saved => bookmarks.save(id, saved)}
        />, element, id))}
    </div>
  );
}
