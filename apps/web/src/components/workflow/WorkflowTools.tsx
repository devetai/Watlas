import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { Notice } from "@watlas/design-system/primitives/notice";
import { controlTexts } from "../../i18n/controls";
import { type Locale, localePath } from "../../i18n/locale";
import CopyLink from "../CopyLink";
import { useBookmarks } from "../useBookmarks";

/** Saving the workflow and copying its address. The workspace draws it into its place on the first view, so the page needs one island. */
export default function WorkflowTools({ locale, id, title }: { locale: Locale; id: string; title: string }) {
  const text = controlTexts[locale];
  const bookmarks = useBookmarks(locale);
  const saved = bookmarks.ids.includes(id);
  return (
    <>
      <BookmarkButton
        words={text.save}
        workflow={title}
        saved={saved}
        busy={!bookmarks.ready}
        lockedBy={bookmarks.locked ? "workflow-saved" : undefined}
        onToggle={next => bookmarks.save(id, next)}
      />
      <CopyLink locale={locale} />
      <output id="workflow-saved">
        {saved && text.saved}
        {bookmarks.warning && (
          <Notice kind="warning" onGround actions={bookmarks.damaged && <a href={localePath(locale, "my-workflows/")}>{text.manage}</a>}>{bookmarks.warning}</Notice>
        )}
      </output>
    </>
  );
}
