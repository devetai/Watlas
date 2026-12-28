import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { type Locale, formatMinutes, localePath } from "../i18n/locale";
import { savedTexts } from "../i18n/saved";
import { bookmarksChanged, type MyWorkflowsData, type WorkflowProgress, type DashboardWorkflow, readMyWorkflows, resetInvalidBookmarks, setBookmark } from "../lib/bookmarks";
import { claimedStatus, removeProgress, storedProgressIds } from "../lib/progress";
import { readRecent, sortByRecent } from "../lib/recent";
import { dataClient } from "../lib/data-client";
import { createGraphLoader } from "../lib/graph-loader";
import BackupPanel from "./BackupPanel";
import Bookmark from "./Bookmark";
import Titled from "./Titled";
import "./my-workflows.css";

// Not from the taxonomy, which would add all its labels to this page.
const domains: Record<Locale, Record<DashboardWorkflow["domain"], string>> = {
  vi: { ai: "AI", development: "Development", "content-creation": "Content Creation" },
  en: { ai: "AI", development: "Development", "content-creation": "Content creation" },
};
/** A workflow without a translation opens in the language it has. */
const url = (locale: Locale, workflow: DashboardWorkflow) => localePath(workflow.lang ?? locale, `workflows/${workflow.id}/`);
const workspaceUrl = (locale: Locale, workflow: DashboardWorkflow) => `${url(locale, workflow)}#workflow-workspace`;

const unavailableStore = { getItem() { throw new Error("Storage unavailable"); } };

/** Progress whose numbers are still loading. The card already has its place, so
 * the list does not jump when they arrive. */
type Shown = WorkflowProgress & { loading?: boolean };

function WorkflowCard({ locale, workflow, summary, progress, children }: {
  locale: Locale; workflow: DashboardWorkflow; summary?: string; progress?: Shown; children?: ReactNode;
}) {
  const text = savedTexts[locale];
  const description = !progress ? summary : progress.loading ? text.loadingProgress
    : progress.status === "completed" ? text.finishedCard(progress.completed)
      : progress.total === null ? text.done(progress.completed)
        : text.progress(progress.completed, progress.total);
  return (
    <li className="saved-row" data-loading={progress?.loading ? "" : undefined}>
      <div>
        <p className="metadata"><strong data-domain={workflow.domain}>{domains[locale][workflow.domain]}</strong>
          <span>{formatMinutes(locale, workflow.estimatedMinutes)}</span></p>
        <h3 lang={workflow.lang}><a href={url(locale, workflow)}>{workflow.title}</a></h3>
        {description && <p>{description}</p>}
        {progress?.loading && progress.status === "in-progress" && <progress className="saved-progress" aria-hidden="true" value={0} />}
        {progress?.status === "in-progress" && progress.total !== null &&
          <progress className="saved-progress" aria-label={text.progressOf(workflow.title)} value={progress.completed} max={progress.total} />}
      </div>
      {children}
    </li>
  );
}

// Reads storage at once, then again as each needed graph arrives.
function useMyWorkflows(locale: Locale, workflows: DashboardWorkflow[], beforeUpdate: () => void) {
  const [data, setData] = useState<(MyWorkflowsData & { inProgress: Shown[]; completed: Shown[]; retrying: boolean; retried: boolean }) | null>(null);
  const [attempt, setAttempt] = useState(0);
  const actions = useRef({ sync() {}, retry() {} });

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retried = false;
    // Replaying every session once per response would be quadratic: collect
    // responses that arrive within the same frame.
    const loader = createGraphLoader(dataClient(locale).execution, () => { timer ??= setTimeout(sync, 16); });
    const read = () => {
      try {
        const next = readMyWorkflows(workflows, window.localStorage, loader.graphs, locale);
        const recent = readRecent(window.localStorage);
        const waiting = next.pending.flatMap((workflow): Shown[] => {
          const status = claimedStatus(workflow.id, window.localStorage);
          return status ? [{ workflow, status, completed: 0, total: null, range: [0, 0], loading: true }] : [];
        });
        const newest = (items: Shown[], status: Shown["status"]) =>
          sortByRecent([...items, ...waiting.filter(item => item.status === status)], item => item.workflow.id, recent);
        return { ...next, inProgress: newest(next.inProgress, "in-progress"), completed: newest(next.completed, "completed") };
      }
      catch { return readMyWorkflows(workflows, unavailableStore, loader.graphs, locale); }
    };
    function sync() {
      clearTimeout(timer);
      timer = undefined;
      const next = read();
      loader.want([...next.pending, ...next.dataUnavailable].map(workflow => workflow.id));
      if (!next.dataUnavailable.length) retried = false;
      beforeUpdate();
      setData({ ...next, retrying: loader.retrying, retried });
    }
    const retry = () => {
      retried = loader.retry() || retried;
      setAttempt(value => value + 1);
      sync();
    };
    actions.current = { sync, retry };
    sync();
    window.addEventListener(bookmarksChanged, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("online", retry);
    return () => {
      clearTimeout(timer);
      loader.dispose();
      window.removeEventListener(bookmarksChanged, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("online", retry);
    };
  }, [locale, workflows, beforeUpdate]);

  return { data, attempt, actions };
}

// Summaries are optional decoration: a failure only leaves them out.
function useSummaries(locale: Locale, needed: boolean, attempt: number) {
  const [summaries, setSummaries] = useState<ReadonlyMap<string, string> | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt requests a failed catalog again
  useEffect(() => {
    if (!needed || summaries) return;
    let active = true;
    dataClient(locale).catalog().then(catalog => {
      if (active) setSummaries(new Map(catalog.workflows.map(({ id, summary }) => [id, summary])));
    }, () => {});
    return () => { active = false; };
  }, [locale, needed, summaries, attempt]);
  return summaries;
}

function OpenLink({ locale, workflow, status, primary }: { locale: Locale; workflow: DashboardWorkflow; status?: WorkflowProgress["status"]; primary?: boolean }) {
  const text = savedTexts[locale];
  const verb = status === "in-progress" ? text.resume : status ? text.review : text.open;
  return <a className={primary ? "button primary" : "button"} href={status ? workspaceUrl(locale, workflow) : url(locale, workflow)} aria-label={text.openLabel(verb, workflow.title)}>{verb}</a>;
}

export default function MyWorkflows({ locale, workflows }: { locale: Locale; workflows: DashboardWorkflow[] }) {
  const text = savedTexts[locale];
  const [resetError, setResetError] = useState<string | null>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const completedHeading = useRef<HTMLHeadingElement>(null);
  const [removed, setRemoved] = useState<DashboardWorkflow | null>(null);
  const [message, setMessage] = useState("");
  const [forgotten, setForgotten] = useState<DashboardWorkflow | null>(null);
  const [dataMessage, setDataMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const progressHeading = useRef<HTMLHeadingElement>(null);
  const attentionHeading = useRef<HTMLHeadingElement>(null);
  const attentionShown = useRef(0);
  const unavailableHeading = useRef<HTMLHeadingElement>(null);
  const unavailableShown = useRef(0);
  const unavailableSection = useRef<HTMLElement>(null);
  const hadFocus = useRef(false);
  const beforeUpdate = useCallback(() => {
    const { activeElement } = document;
    hadFocus.current ||= !!activeElement && (!!unavailableSection.current?.contains(activeElement) || !!activeElement.closest("[data-loading]"));
  }, []);
  const { data, attempt, actions } = useMyWorkflows(locale, workflows, beforeUpdate);
  const summaries = useSummaries(locale, Boolean(data && data.saved.length + data.needsAttention.length + data.dataUnavailable.length), attempt);

  // An answer can remove the focused button or card: continue at the progress it
  // revealed, or at the problem it uncovered.
  useEffect(() => {
    const attention = data?.needsAttention.length ?? 0;
    const unavailable = data?.dataUnavailable.length ?? 0;
    if (hadFocus.current && document.activeElement === document.body) {
      (attention > attentionShown.current ? attentionHeading
        : unavailable > unavailableShown.current ? unavailableHeading : progressHeading).current?.focus();
    }
    attentionShown.current = attention;
    unavailableShown.current = unavailable;
    hadFocus.current = false;
  }, [data]);

  function forget({ workflow, status }: WorkflowProgress) {
    if (!window.confirm(text.confirmForget(workflow.title))) return;
    try {
      removeProgress(workflow.id, window.localStorage);
      setMessage(text.forgotten(workflow.title));
      setForgotten(workflow);
    } catch {
      setMessage(text.notForgotten);
    }
    actions.current.sync();
    requestAnimationFrame(() => (status === "completed" ? completedHeading : progressHeading).current?.focus());
  }

  function undoRemove() {
    if (!removed) return;
    try {
      const result = setBookmark(window.localStorage, removed.id, true, locale);
      setResetError(result.error);
      if (!result.error) setRemoved(null);
      window.dispatchEvent(new Event(bookmarksChanged));
    } catch {
      setResetError(text.noStorage);
    }
    savedHeading.current?.focus();
  }

  async function forgetUnknown(ids: string[], button: HTMLElement) {
    if (checking) return;
    if (!window.confirm(text.confirmUnknown(ids.length, ids.join(", ")))) return;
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
  }

  function reset() {
    if (!window.confirm(text.confirmResetList)) return;
    try {
      const result = resetInvalidBookmarks(window.localStorage, locale);
      setResetError(result.error);
      window.dispatchEvent(new Event(bookmarksChanged));
      if (!result.error) requestAnimationFrame(() => savedHeading.current?.focus());
    } catch {
      setResetError(text.noStorage);
      actions.current.sync();
    }
  }

  if (!data) return <output className="saved-loading">{text.reading}</output>;
  const pending = data.pending.length > 0;
  const incomplete = pending || data.dataUnavailable.length > 0 || data.progressUnavailable;
  const status = pending ? text.pending
    : data.retrying ? text.retrying
      : data.retried ? text.retried
        : "";
  const states = new Map([...data.inProgress, ...data.completed].map(item => [item.workflow.id, item]));
  let unknown: string[] = [];
  try {
    const known = new Set(workflows.map(({ id }) => id));
    unknown = storedProgressIds(window.localStorage).filter(id => !known.has(id));
  } catch { /* Reported by progressUnavailable. */ }
  return (
    <div className="my-workflows">
      {/* While loading, the cards say so themselves; a visible line would push them down. */}
      <output className={pending && !message ? "sr-only" : "saved-status"}><Titled text={pending && message ? message : status || message} workflow={forgotten} /></output>
      {data.inProgress.length + data.saved.length + data.completed.length > 3 && <nav className="saved-jump" aria-label={text.onPage}>
        <a href="#my-in-progress">{text.inProgress}</a><a href="#my-saved">{text.saved}</a><a href="#my-completed">{text.completed}</a><a href="#my-data">{text.data}</a>
      </nav>}
      {data.progressUnavailable && <output className="saved-warning">{text.partial}</output>}
      {data.needsAttention.length > 0 && <section aria-labelledby="my-attention">
        <h2 tabIndex={-1} ref={attentionHeading} id="my-attention">{text.attention}</h2>
        <output className="saved-warning">{text.attentionNote}</output>
        <ul className="saved-list">{data.needsAttention.map(workflow => (
          <WorkflowCard key={workflow.id} locale={locale} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="button" href={workspaceUrl(locale, workflow)} aria-label={text.openLabel(text.check, workflow.title)}>{text.check}</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      {data.dataUnavailable.length > 0 && <section ref={unavailableSection} aria-labelledby="my-unavailable">
        <h2 tabIndex={-1} ref={unavailableHeading} id="my-unavailable">{text.unavailable}</h2>
        <output className="saved-warning">{text.unavailableNote}</output>
        <button className="button" type="button" aria-disabled={data.retrying} onClick={() => { if (!data.retrying) actions.current.retry(); }}>{text.retry}</button>
        <ul className="saved-list">{data.dataUnavailable.map(workflow => (
          <WorkflowCard key={workflow.id} locale={locale} workflow={workflow} summary={summaries?.get(workflow.id)}>
            <a className="button" href={workspaceUrl(locale, workflow)} aria-label={text.openLabel(text.open, workflow.title)}>{text.openWorkflow}</a>
          </WorkflowCard>
        ))}</ul>
      </section>}
      <section aria-labelledby="my-in-progress">
        <h2 tabIndex={-1} ref={progressHeading} id="my-in-progress">{text.inProgress}{!incomplete && <span> ({data.inProgress.length})</span>}</h2>
        {data.inProgress.length ? (
          <ul className="saved-list">{data.inProgress.map((item, index) => (
            <WorkflowCard key={item.workflow.id} locale={locale} workflow={item.workflow}
              progress={item}>
              <div className="saved-actions">
                <OpenLink locale={locale} workflow={item.workflow} status={item.status} primary={index === 0} />
                <button type="button" className="button quiet" aria-label={text.forgetLabel(item.workflow.title)} onClick={() => forget(item)}>{text.forget}</button>
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? text.loadingProgress : incomplete ? text.progressUnread : text.noProgress}</p>}
      </section>
      <section aria-labelledby="my-saved">
        <h2 tabIndex={-1} ref={savedHeading} id="my-saved">{text.saved}{data.bookmarks.status === "ready" && <span> ({data.saved.length})</span>}</h2>
        {data.bookmarks.warning && <output className="saved-warning">{data.bookmarks.warning}</output>}
        {removed && !data.saved.some(({ id }) => id === removed.id) && <div className="saved-undo">
          <output><Titled text={text.removed(removed.title)} workflow={removed} /></output>
          <button type="button" className="button" onClick={undoRemove}>{text.undo}</button>
        </div>}
        {resetError && <output className="saved-warning">{resetError}</output>}
        {data.bookmarks.status === "invalid" && <button className="button" type="button" onClick={reset}>{text.resetList}</button>}
        {data.unavailableBookmarkCount > 0 && <output className="saved-warning">
          {text.missingSaved(data.unavailableBookmarkCount)}
        </output>}
        {data.saved.length > 0 ? (
          <ul className="saved-list">{data.saved.map(workflow => (
            <WorkflowCard key={workflow.id} locale={locale} workflow={workflow} summary={summaries?.get(workflow.id)} progress={states.get(workflow.id)}>
              <div className="saved-actions">
                <OpenLink locale={locale} workflow={workflow} status={states.get(workflow.id)?.status} />
                <Bookmark locale={locale} workflowId={workflow.id} title={workflow.title} onRemoved={() => {
                  setRemoved(workflow);
                  requestAnimationFrame(() => savedHeading.current?.focus());
                }} />
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : data.bookmarks.status === "ready" && <p className="saved-empty">{text.noSaved}</p>}
      </section>
      <section aria-labelledby="my-completed">
        <h2 tabIndex={-1} ref={completedHeading} id="my-completed">{text.completed}{!incomplete && <span> ({data.completed.length})</span>}</h2>
        {data.completed.length ? (
          <ul className="saved-list">{data.completed.map(item => (
            <WorkflowCard key={item.workflow.id} locale={locale} workflow={item.workflow} progress={item}>
              <div className="saved-actions">
                <OpenLink locale={locale} workflow={item.workflow} status={item.status} />
                <button type="button" className="button quiet" aria-label={text.forgetLabel(item.workflow.title)} onClick={() => forget(item)}>{text.forget}</button>
              </div>
            </WorkflowCard>
          ))}</ul>
        ) : <p className="saved-empty">{pending ? text.loadingProgress : incomplete ? text.completedUnread : text.noCompleted}</p>}
      </section>
      <BackupPanel locale={locale} workflows={workflows} unusable={[...data.needsAttention.map(({ id }) => id), ...unknown]} unchecked={data.pending.length + data.dataUnavailable.length} message={dataMessage} setMessage={setDataMessage} onImported={() => {
        actions.current.sync();
        window.dispatchEvent(new Event(bookmarksChanged));
      }}>
        {unknown.length > 0 && <p>{text.unknownNote(unknown.length)} <button type="button" className="button" aria-disabled={checking} onClick={event => { void forgetUnknown(unknown, event.currentTarget); }}>{text.removeUnknown}</button></p>}
      </BackupPanel>
    </div>
  );
}
