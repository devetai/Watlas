import { SiteHeader, type SiteHeaderProps } from "@watlas/design-system/components/site-header";
import { createThemeStore } from "@watlas/design-system/theme/theme";
import { type ComponentType, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { controlTexts } from "../../i18n/controls";
import { headerTexts } from "../../i18n/site";
import { followLanguage } from "../../lib/language-link";
import { isApple, isSearchKey, isWriting } from "../../lib/search-shortcut";
import { readFrame } from "./frame";
import type { SearchPanelProps } from "./SearchPanel";
import { useHistoryPanel } from "./useHistoryPanel";

const theme = createThemeStore("watlas:theme");
const never = () => () => {};
const onApple = () => isApple(navigator.platform);

/** Calls once the page has loaded and has nothing else to do. Not for readers who save data. */
const whenIdle = (act: () => void) => {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  // Safari has no requestIdleCallback.
  const wait = () => "requestIdleCallback" in window ? requestIdleCallback(act) : setTimeout(act, 1000);
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { once: true });
};
/** Says that a part of the page did not load, with a way to load it again. After a new release that is the only way. */
const tellFailure = () => {
  const notice = document.getElementById("load-error");
  if (!notice) return;
  notice.hidden = false;
  notice.scrollIntoView({ block: "center" });
  notice.querySelector("a")?.focus({ preventScroll: true });
};

/** Header of every page. `frame` comes from packFrame. All its links are in the HTML; without script the menu of a phone stands open and no dead control is shown. */
export default function Header({ frame }: { frame: string }) {
  const { locale, ...links } = useMemo(() => readFrame(frame), [frame]);
  const [text, controls] = [headerTexts[locale], controlTexts[locale]];
  const choice = useSyncExternalStore(theme.subscribe, theme.get, theme.getServer);
  const apple = useSyncExternalStore(never, onApple, () => false);
  const { open, words, show, close, type, follow } = useHistoryPanel();
  const [Panel, setPanel] = useState<ComponentType<SearchPanelProps>>();
  const [resume, setResume] = useState<SiteHeaderProps["resume"]>();

  const load = useCallback(() => import("./SearchPanel").then(({ default: part }) => setPanel(() => part)), []);
  const prepare = useCallback(() => {
    // A failure is told when the reader really opens the search.
    load().catch(() => {});
  }, [load]);
  // Most readers never wait for the panel.
  useEffect(() => whenIdle(prepare), [prepare]);
  useEffect(() => {
    if (!open || Panel) return;
    let waits = true;
    load().catch(() => {
      if (!waits) return;
      // After a step back the browser moves the page to its old place. The notice comes into view after that.
      if (close()) addEventListener("popstate", () => requestAnimationFrame(() => requestAnimationFrame(tellFailure)), { once: true });
      else tellFailure();
    });
    return () => {
      waits = false;
    };
  }, [open, Panel, load, close]);
  // What is typed before the panel is there goes into its field.
  useEffect(() => {
    if (!open || Panel) return;
    const keep = (event: KeyboardEvent) => {
      const { key } = event;
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || isWriting(event.target)) return;
      if (key === "Escape") close();
      else if (key === "Backspace") type(words.slice(0, -1));
      else if (key.length === 1) type(words + key);
      // Enter would press what has the focus. There is no result yet that it could open.
      else if (key !== "Enter") return;
      event.preventDefault();
    };
    addEventListener("keydown", keep, true);
    return () => removeEventListener("keydown", keep, true);
  }, [open, Panel, words, close, type]);
  const readResume = () => {
    // Without it the menu has one line less.
    import("./resume").then(({ readResume: read }) => read(locale)).then(setResume, () => {});
  };

  useEffect(() => followLanguage("header a[hreflang], footer a[hreflang]"), []);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!isSearchKey(event, apple) || isWriting(event.target) || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      show();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [show, apple]);

  return (
    <>
      <SiteHeader
        {...links}
        skip={{ href: "#main", label: text.skip }}
        navLabel={text.navigation}
        menuLabel={text.menu}
        resume={resume}
        onMenu={readResume}
        search={{ label: text.search, keys: apple ? "Meta+K" : "Control+K", busy: open && !Panel, onOpen: show, onIntent: prepare }}
        theme={{ label: controls.theme, names: controls, value: choice, onChange: theme.set }}
      />
      {Panel && <Panel locale={locale} fields={links.fields} open={open} words={words} onClose={close} onType={type} onFollow={follow} />}
    </>
  );
}
