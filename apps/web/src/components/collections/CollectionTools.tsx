import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { Notice } from "@watlas/design-system/primitives/notice";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { controlTexts } from "../../i18n/controls";
import { type Locale, localePath } from "../../i18n/locale";
import CopyLink from "../CopyLink";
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
  useEffect(() => {
    setPlaces([...document.querySelectorAll<HTMLElement>("[data-save]:not(article)")].map(element => ({
      element, id: element.dataset.save ?? "", title: element.closest("article")?.querySelector("a")?.textContent ?? "",
    })));
  }, []);

  return (
    <div className="collection-tools">
      <CopyLink locale={locale} />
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
