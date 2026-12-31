import { Button, ButtonLink } from "@watlas/design-system/primitives/button";
import { ConfirmDialog } from "@watlas/design-system/primitives/confirm-dialog";
import { Empty } from "@watlas/design-system/primitives/empty";
import { Notice } from "@watlas/design-system/primitives/notice";
import { toast, Toasts } from "@watlas/design-system/primitives/toast";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Locale, localePath } from "../../i18n/locale";
import { savedTexts } from "../../i18n/saved";
import { bookmarksChanged, type DashboardWorkflow, resetInvalidBookmarks, setBookmark } from "../../lib/bookmarks";
import { dataClient } from "../../lib/data-client";
import { progressKey, removeProgress, storedProgressIds } from "../../lib/progress";
import BackupPanel from "../BackupPanel";
import { ActiveRow, DoneRow, Lead, SavedRow, workspaceOf, WorkflowName } from "./rows";
import { Some } from "./Some";
import { type Shown, useDesk } from "./useDesk";
import Titled from "../Titled";

type Place = { current: HTMLElement | null };
export type Question = { text: string; yes: string; act: () => void };

/** My workflows: one thing to go on with, then what is under way, saved and completed. Being saved and having progress are independent. */
export default function Desk({ locale, title, workflows, reading }: { locale: Locale; title: string; workflows: DashboardWorkflow[]; reading: ReactNode }) {
  const text = savedTexts[locale];
  const [question, setQuestion] = useState<Question | null>(null);
  /** Runs when the dialog has closed and given the focus back: behind an open dialog nothing can take it. */
  const asked = useRef(false);
  const agreed = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (question) {
      asked.current = true;
      return;
    }
    const act = agreed.current;
    agreed.current = null;
    if (act) act();
    // Another tab took away what the question was about, and with it the place to return to.
    else if (asked.current && document.activeElement === document.body) setWanted([lead, activeHeading, page]);
    asked.current = false;
  }, [question]);
  const [listError, setListError] = useState<string | null>(null);
  const [dataMessage, setDataMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const [wanted, setWanted] = useState<Place[]>([]);
  const page = useRef<HTMLHeadingElement>(null);
  const lead = useRef<HTMLElement>(null);
  const activeHeading = useRef<HTMLHeadingElement>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const completedHeading = useRef<HTMLHeadingElement>(null);
  const attentionHeading = useRef<HTMLHeadingElement>(null);
  const attentionShown = useRef(0);
  const unavailableHeading = useRef<HTMLHeadingElement>(null);
  const unavailableShown = useRef(0);
  const hadFocus = useRef(false);
  const beforeUpdate = useCallback(() => {
    const { activeElement } = document;
    hadFocus.current ||= !!activeElement?.closest("main section");
  }, []);
  const { data, actions } = useDesk(locale, workflows, beforeUpdate);
  /** A section can be gone with its last entry: then the next one above it, and at last the title of the page. */
  const focusOn = (...places: Place[]) => setWanted([...places, page]);
  // Drawn together with the change that asked for it, so what is found here is what remains.
  useEffect(() => wanted.find(({ current }) => current)?.current?.focus(), [wanted]);

  // An answer can remove the focused button or row: continue at the progress it revealed, or at the problem it uncovered.
  useEffect(() => {
    const attention = data?.needsAttention.length ?? 0;
    const unavailable = data?.dataUnavailable.length ?? 0;
    if (hadFocus.current && document.activeElement === document.body) {
      const places = attention > attentionShown.current ? [attentionHeading] : unavailable > unavailableShown.current ? [unavailableHeading] : [lead, activeHeading, page];
      places.find(({ current }) => current)?.current?.focus();
    }
    attentionShown.current = attention;
    unavailableShown.current = unavailable;
    hadFocus.current = false;
  }, [data]);

  const explore = localePath(locale, "explore/");
  if (!data) return reading;

  function forget({ workflow, status }: Shown) {
    const stored = () => window.localStorage.getItem(progressKey(workflow.id));
    let before: string | null = null;
    try { before = stored(); } catch { /* The deletion says it. */ }
    setQuestion({
      text: text.confirmForget(workflow.title), yes: text.forget, act: () => {
        try {
          // The answer was about what stood here when the question came.
          if (stored() !== before) toast(text.changed, { kind: "error" });
          else {
            removeProgress(workflow.id, window.localStorage);
            toast(<Titled text={text.forgotten(workflow.title)} workflow={workflow} />);
          }
        } catch {
          toast(text.notForgotten, { kind: "error" });
        }
        actions.current.sync();
        if (status === "completed") focusOn(completedHeading);
        else focusOn(activeHeading, lead);
      },
    });
  }

  function changeBookmark(workflow: DashboardWorkflow, saved: boolean) {
    try {
      const result = setBookmark(window.localStorage, workflow.id, saved, locale);
      setListError(result.error);
      window.dispatchEvent(new Event(bookmarksChanged));
      if (!result.error && !saved) toast(<Titled text={text.removed(workflow.title)} workflow={workflow} />, { undo: { label: text.undo, onAct: () => changeBookmark(workflow, true) } });
    } catch {
      setListError(text.noStorage);
    }
    focusOn(savedHeading);
  }

  function resetList() {
    setQuestion({
      text: text.confirmResetList, yes: text.resetList, act: () => {
        try {
          const result = resetInvalidBookmarks(window.localStorage, locale);
          setListError(result.error);
          window.dispatchEvent(new Event(bookmarksChanged));
        } catch {
          setListError(text.noStorage);
          actions.current.sync();
        }
        focusOn(savedHeading);
      },
    });
  }

  function forgetUnknown(ids: string[], button: HTMLElement) {
    if (checking) return;
    setQuestion({
      text: text.confirmUnknown(ids.length, ids.join(", ")), yes: text.removeUnknown, act: () => {
        void (async () => {
          setChecking(true);
          setDataMessage(text.checkingLibrary);
          try {
            // This page may be older than the library: a workflow published since then is not gone.
            const gone = await Promise.all(ids.map(id => dataClient(locale).isRemoved(id)));
            if (gone.includes(false)) {
              setDataMessage(text.libraryChanged);
            } else {
              for (const id of ids) removeProgress(id, window.localStorage);
              setDataMessage(text.unknownRemoved(ids.length));
              // The button goes away; focus follows only if the reader has not moved on.
              if (document.activeElement === button || document.activeElement === document.body) document.getElementById("my-data")?.focus();
            }
          } catch {
            setDataMessage(text.libraryUnchecked);
          }
          setChecking(false);
          actions.current.sync();
        })();
      },
    });
  }

  const { bookmarks, saved, inProgress, completed, needsAttention, dataUnavailable, progressUnavailable } = data;
  const pending = data.pending.length > 0;
  const closed = progressUnavailable && bookmarks.status === "unavailable";
  const incomplete = pending || dataUnavailable.length > 0 || progressUnavailable;
  const status = data.retrying ? text.retrying : data.retried ? text.retried : "";
  const states = new Map([...inProgress, ...completed].map(item => [item.workflow.id, item]));
  const [first, ...rest] = inProgress;
  let unknown: string[] = [];
  try {
    const known = new Set(workflows.map(({ id }) => id));
    unknown = storedProgressIds(window.localStorage).filter(id => !known.has(id));
  } catch { /* Said by progressUnavailable. */ }
  const nothing = !incomplete && !inProgress.length && !completed.length && !saved.length && !needsAttention.length && !data.unavailableBookmarkCount && bookmarks.status === "ready";
  const empty = (sentence: string) => <p className="muted">{sentence}</p>;

  return (
    <>
      <div className="wrap desk-top">
        <header className="desk-head">
          <h1 ref={page} tabIndex={-1}>{title}</h1>
          <nav aria-label={text.onPage}>
            {inProgress.length + saved.length + completed.length > 3 ? <>
              {rest.length > 0 && <a href="#my-in-progress">{text.inProgress}</a>}
              <a href="#my-saved">{text.saved}</a><a href="#my-completed">{text.completed}</a><a href="#my-data">{text.data}</a>
            </> : <a href={explore}>{text.explore}</a>}
          </nav>
        </header>
        <output className="desk-said">{status && <Notice compact onGround>{status}</Notice>}</output>
        {/* Heard, not seen: the entries and the sections below say so themselves. */}
        <output className="said">{pending ? text.pending : [needsAttention.length > 0 && text.attention, dataUnavailable.length > 0 && text.unavailable].filter(Boolean).join(". ")}</output>
        <output className="desk-said">
          {closed ? <Notice kind="warning" onGround title={text.closed}>{text.closedNote}</Notice> : progressUnavailable && <Notice kind="warning" onGround>{text.partial}</Notice>}
        </output>
        {nothing && <Empty level="h2" large title={text.nothing} actions={<>
          <ButtonLink href={explore} iconEnd="next">{text.explore}</ButtonLink>
          <ButtonLink look="plain" href={localePath(locale, "collections/")}>{text.paths}</ButtonLink>
        </>}>{text.how} {text.noSaved}</Empty>}
        {first && <Lead key={first.workflow.id} locale={locale} item={first} headingRef={lead} onForget={forget} />}
      </div>
      {!nothing && !closed && <div className="sheet"><div className="wrap">
        {needsAttention.length > 0 && <section className="desk-trouble" aria-labelledby="my-attention">
          <h2 tabIndex={-1} ref={attentionHeading} id="my-attention">{text.attention}</h2>
          <p>{text.attentionNote}</p>
          <ul>{needsAttention.map(workflow => (
            <li key={workflow.id}><WorkflowName locale={locale} workflow={workflow} />
              <ButtonLink look="plain" href={workspaceOf(locale, workflow)} aria-label={text.openLabel(text.check, workflow.title)}>{text.check}</ButtonLink></li>
          ))}</ul>
        </section>}
        {dataUnavailable.length > 0 && <section className="desk-trouble" aria-labelledby="my-unavailable">
          <h2 tabIndex={-1} ref={unavailableHeading} id="my-unavailable">{text.unavailable}</h2>
          <p>{text.unavailableNote}</p>
          <Button look="plain" icon="reset" busy={data.retrying} onClick={() => { if (!data.retrying) actions.current.retry(); }}>{text.retry}</Button>
          <ul>{dataUnavailable.map(workflow => (
            <li key={workflow.id}><WorkflowName locale={locale} workflow={workflow} />
              <ButtonLink look="text" href={workspaceOf(locale, workflow)} aria-label={text.openLabel(text.open, workflow.title)}>{text.openWorkflow}</ButtonLink></li>
          ))}</ul>
        </section>}
        {(rest.length > 0 || !first) && <section aria-labelledby="my-in-progress">
          <h2 tabIndex={-1} ref={activeHeading} id="my-in-progress">{text.inProgress}</h2>
          {rest.length > 0
            ? <Some locale={locale} items={rest} first={10}>{item => <ActiveRow key={item.workflow.id} locale={locale} item={item} onForget={forget} />}</Some>
            : empty(pending ? text.loadingProgress : incomplete ? text.progressUnread : text.noProgress)}
        </section>}
        <div className="grid desk-two">
          <section className="desk-main" aria-labelledby="my-saved">
            <h2 tabIndex={-1} ref={savedHeading} id="my-saved">{text.saved}</h2>
            <output>{(bookmarks.warning ?? listError) && <Notice kind="warning" actions={bookmarks.status === "invalid" && <Button look="text" icon="reset" onClick={resetList}>{text.resetList}</Button>}>{listError ?? bookmarks.warning}</Notice>}</output>
            {data.unavailableBookmarkCount > 0 && <Notice>{text.missingSaved(data.unavailableBookmarkCount)}</Notice>}
            {saved.length > 0
              ? <Some locale={locale} className="desk-index" items={saved} first={12}>{workflow => <SavedRow key={workflow.id} locale={locale} workflow={workflow} item={states.get(workflow.id)} onRemove={() => changeBookmark(workflow, false)} />}</Some>
              : bookmarks.status === "ready" && empty(text.noSaved)}
          </section>
          <section className="desk-aside" aria-labelledby="my-completed">
            <h2 tabIndex={-1} ref={completedHeading} id="my-completed">{text.completed}</h2>
            {completed.length > 0
              ? <Some locale={locale} className="desk-index" items={completed} first={12}>{item => <DoneRow key={item.workflow.id} locale={locale} item={item} onForget={forget} />}</Some>
              : empty(pending ? text.loadingProgress : incomplete ? text.completedUnread : text.noCompleted)}
          </section>
        </div>
      </div></div>}
      {!closed && <BackupPanel locale={locale} workflows={workflows} unusable={[...needsAttention.map(({ id }) => id), ...unknown]} unchecked={data.pending.length + dataUnavailable.length} message={dataMessage} setMessage={setDataMessage} ask={setQuestion} onImported={() => {
        actions.current.sync();
        window.dispatchEvent(new Event(bookmarksChanged));
      }}>
        {unknown.length > 0 && <p>{text.unknownNote(unknown.length)} <Button look="text" busy={checking} onClick={event => forgetUnknown(unknown, event.currentTarget)}>{text.removeUnknown}</Button></p>}
      </BackupPanel>}
      {createPortal(<ConfirmDialog open={!!question} title={question?.text ?? ""} action={question?.yes ?? ""} cancel={text.cancel} onConfirm={() => { agreed.current = question?.act ?? null; }} onClose={() => setQuestion(null)} />, document.body)}
      <Toasts closeLabel={text.close} />
    </>
  );
}
