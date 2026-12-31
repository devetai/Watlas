import { useEffect, useMemo, useRef, useState } from "react";
import { WorkflowMap } from "@watlas/diagram/map";
import {
  type Action, canComplete, itemKey, nodeOf, outgoing, progressSummary,
  selectedPath, transition, wouldInvalidate,
} from "@watlas/workflow-core";
import { type Locale, localePath } from "../i18n/locale";
import { workspaceTexts } from "../i18n/workspace";
import { unpackWorkspace } from "../lib/workspace-data";
import { Content } from "./Content";
import { useSession } from "./useSession";
import "@watlas/design-system/patterns/workspace.css";

type Props = {
  locale: Locale;
  data: string;
  /** What the reader should have in hand at the end. */
  outputs?: string[];
  /** The following workflow of a learning path. */
  next?: { href: string; title: string };
};

export default function Workspace({ locale, data, outputs = [], next }: Props) {
  const text = workspaceTexts[locale];
  const { workflow, content } = useMemo(() => unpackWorkspace(data), [data]);
  const [view, setView] = useState<string | null>(null);
  const { session, requiresReset, warning, notice, unsaved, diverged, canRetry, save, retry, keepMine, useStored, begin } = useSession(workflow, () => setView(null), locale);
  const [transitionError, setTransitionError] = useState(false);
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [showDiagram, setShowDiagram] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = matchMedia("(max-width: 899px)");
    const sync = () => {
      if (!media.matches) {
        dialog.current?.close();
        setShowDiagram(false);
      }
      setMobile(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    // The interactive step list replaces the static one, which stays available on request.
    document.querySelector(".static-steps")?.removeAttribute("open");
    return () => media.removeEventListener("change", sync);
  }, []);

  // The overview link is static so it works before hydration; its words follow the progress.
  const state = session?.status;
  useEffect(() => {
    const link = document.getElementById("workflow-jump");
    if (link) link.textContent = state === "completed" ? text.jumpDone : state ? text.jumpResume : text.jump;
  }, [state, text]);

  const active = session?.activeNodeId;
  const node = nodeOf(workflow, view ?? active ?? workflow.entryNode);
  const preview = node.id !== (active ?? workflow.entryNode);
  const progress = session && progressSummary(workflow, session);
  const finished = session?.status === "completed";
  const canChangeDecision = !!session && preview && node.type === "decision" &&
    session.completedNodeIds.includes(node.id);
  const ready = session && canComplete(workflow, session, node.id);
  const required = node.checklist?.filter(item => item.required) ?? [];
  const missing = required.filter(item => session?.checklist[itemKey(node.id, item.id)] !== true).length;
  const gateHelp = node.type === "checkpoint"
    ? (required.length ? text.gateCheckpoint(missing) : text.gateConfirm)
    : text.gate(missing);

  // Steps the reader can page through: those on the way that is known so far.
  const steps = selectedPath(workflow, session?.decisions ?? {}).filter(id => {
    const { type } = nodeOf(workflow, id);
    return type === "start" ? !session : type !== "end" || finished;
  });
  const position = steps.indexOf(node.id);
  const previousStep = position > 0 ? nodeOf(workflow, steps[position - 1]) : null;
  const nextStep = position >= 0 && position < steps.length - 1 ? nodeOf(workflow, steps[position + 1]) : null;
  const choices = finished ? workflow.nodes.flatMap(item => {
    const option = item.options?.find(({ id }) => id === session.decisions[item.id]);
    return option ? [`${item.label} → ${option.label}`] : [];
  }) : [];

  function focusGuide() {
    requestAnimationFrame(() => {
      workspace.current?.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    });
  }

  // Links into the workspace lead to the current step, past the map in front of it.
  const enter = useRef(focusGuide);
  enter.current = focusGuide;
  const shown = mobile !== null;
  useEffect(() => {
    if (!shown) return;
    const link = document.getElementById("workflow-jump");
    const follow = () => enter.current();
    // Reload and Back return the reader to where they were; only a followed link leads to the step.
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (location.hash === "#workflow-workspace" && visit?.type === "navigate") follow();
    link?.addEventListener("click", follow);
    return () => link?.removeEventListener("click", follow);
  }, [shown]);

  function inspect(id: string) {
    dialog.current?.close();
    setView(id);
    focusGuide();
  }

  const unsavedBox = useRef<HTMLDivElement>(null);
  /** The buttons that settle unsaved work disappear with the problem. */
  function settle(action: () => boolean) {
    if (!action()) {
      // A failed choice is replaced by the retry button: keep the reader's place.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) unsavedBox.current?.querySelector("button")?.focus({ preventScroll: true });
      });
      return;
    }
    setView(null);
    focusGuide();
  }

  function restart() {
    if (requiresReset) {
      if (!window.confirm(text.confirmReset)) return;
    } else if (session && !window.confirm(text.confirmRestart(finished))) return;
    setTransitionError(false);
    begin();
    setView(null);
    focusGuide();
  }

  function branchWarning(nodeId: string, optionId: string) {
    const option = nodeOf(workflow, nodeId).options?.find(({ id }) => id === optionId);
    const done = session?.completedNodeIds ?? [];
    const lost = done.length - done.indexOf(nodeId) - 1;
    return text.confirmBranch(option?.label, lost, finished);
  }

  function dispatch(action: Action) {
    if (!session) return;
    if (action.type === "choose" &&
        wouldInvalidate(workflow, session, action.nodeId, action.optionId) &&
        !window.confirm(branchWarning(action.nodeId, action.optionId))) return;
    let result: typeof session;
    try {
      result = transition(workflow, session, action);
    } catch {
      setTransitionError(true);
      return;
    }
    setTransitionError(false);
    const saved = save(result);
    setView(null);
    if (!saved || action.type === "choose" || action.type === "complete") focusGuide();
  }

  // Reserve workspace space during static-first hydration; the no-JS stylesheet
  // hides this inert loading region so the static summary stays accessible.
  if (mobile === null) return (
    <section className="workspace workspace-loading" aria-label={text.region} aria-busy="true">
      <div className="workspace-bar"><output>{text.preparing}</output></div>
    </section>
  );
  const diagram = !mobile || showDiagram ? (
    <WorkflowMap locale={locale} workflow={workflow} session={session} view={node.id} onPreview={inspect} overview={mobile} />
  ) : null;

  return (
    <section ref={workspace} className="workspace" aria-label={text.region}>
      <div className="workspace-bar">
        <div className="workspace-status">
        <span className="workspace-progress" aria-live="polite">
          {progress ? (progress.total === null
            ? text.done(progress.completed)
            : text.progress(progress.completed, progress.total)) : text.notStarted}
        </span>
        {progress && (progress.total === null
          ? <span className="workspace-hint">{text.range(progress.range)}</span>
          : <progress aria-label={text.progressBar} value={progress.completed} max={progress.total} />)}
        </div>
        <div className="workspace-actions">
          {mobile && (
            <button type="button" className="button" aria-haspopup="dialog" onClick={() => {
              dialog.current?.showModal();
              setShowDiagram(true);
            }}>{text.openMap}</button>
          )}
          {session && <button type="button" className="button" onClick={restart}>{text.reset}</button>}
        </div>
      </div>
      {transitionError && <p className="workspace-warning" role="alert">{text.failed}</p>}
      {warning && !unsaved && <output className="workspace-warning">{warning}</output>}
      <output className="workspace-notice">{notice}</output>
      <div className="workspace-grid">
        {mobile ? (
          <dialog ref={dialog} aria-label={text.map} onClose={() => setShowDiagram(false)}>
            <div className="workspace-actions">
              <strong>{text.map}</strong>
              <button type="button" className="button" onClick={() => dialog.current?.close()}>{text.closeMap}</button>
            </div>
            {diagram}
          </dialog>
        ) : <div className="workspace-map">
          <button type="button" className="button skip-map" onClick={focusGuide}>{text.skipMap}</button>
          {diagram}
        </div>}
        <div className="workspace-guide">
          {preview && (
            <div className="workspace-actions">
              <strong>{text.preview}</strong>
              <button type="button" className="button" onClick={() => inspect(active ?? workflow.entryNode)}>
                {finished ? text.backToResult : session ? text.backToStep : text.backToStart}
              </button>
            </div>
          )}
          {position >= 0 && text.kinds[node.type] && <p className="step-kind">{text.step(position + (session ? 1 : 0), text.kinds[node.type])}</p>}
          <h2 ref={heading} tabIndex={-1}>
            {node.type === "end" ? (finished && !preview ? text.finished : text.end) : node.label}
          </h2>
          {preview && <p className="workspace-hint">{canChangeDecision
            ? text.canChange
            : session?.completedNodeIds.includes(node.id) ? text.completedStep
            : text.previewOnly}</p>}
          {node.type === "start" && <p>{text.intro}</p>}
          {node.type === "end" && finished && !preview && <>
            <p>{text.finishedNote(session.completedNodeIds.length)}</p>
            {outputs.length > 0 && <div className="completion-list">
              <h3>{text.outputs}</h3>
              <ul>{outputs.map(item => <li key={item}>{item}</li>)}</ul>
            </div>}
            {choices.length > 0 && <div className="completion-list">
              <h3>{text.choices}</h3>
              <ul>{choices.map(item => <li key={item}>{item}</li>)}</ul>
            </div>}
            <div className="completion-links">
              {next && <a className="button primary" href={next.href}>{text.nextInPath(next.title)}</a>}
              <a className="button" href={localePath(locale, "my-workflows/")}>{text.saved}</a>
              {document.getElementById("related-workflows") && <a className="button" href="#related-workflows">{text.related}</a>}
              <a className="button" href={localePath(locale, "explore/")}>{text.explore}</a>
            </div>
          </>}
          {!session && <>
            {preview && <p className="workspace-hint">{text.startHint}</p>}
            <button type="button" className="button primary" onClick={restart}>
              {requiresReset ? text.resetProgress : text.start}
            </button>
          </>}
          <Content key={node.id} locale={locale} blocks={content[node.id] ?? []} />
          {!!node.options?.length && (
            // biome-ignore lint/a11y/useSemanticElements: these are actions, not form fields
            <div className="choices" role="group" aria-label={text.branch}>
              {node.options.map(option => {
                const target = outgoing(workflow, node.id).find(edge => edge.option === option.id)?.target;
                const hint = `choice-${option.id}`;
                return (
                  <button key={option.id} className="button choice" type="button"
                    aria-label={option.label} aria-describedby={hint}
                    aria-pressed={session?.decisions[node.id] === option.id}
                    disabled={!session || (preview && !session.completedNodeIds.includes(node.id))}
                    onClick={() => dispatch({ type: "choose", nodeId: node.id, optionId: option.id })}>
                    {option.label}
                    {target && <small id={hint}>{text.leadsTo(nodeOf(workflow, target).label)}</small>}
                  </button>
                );
              })}
            </div>
          )}
          {!!node.checklist?.length && (
            <fieldset disabled={!session || preview}>
              <legend>{text.checklist}</legend>
              {node.checklist.map(item => (
                <label key={item.id}>
                  <input type="checkbox" checked={session?.checklist[itemKey(node.id, item.id)] === true}
                    onChange={event => dispatch({ type: "toggle", nodeId: node.id, itemId: item.id, checked: event.target.checked })} />
                  <span>{item.label}{item.required && <small> · {text.required}</small>}</span>
                </label>
              ))}
            </fieldset>
          )}
          {node.type === "checkpoint" && (
            <label>
              <input type="checkbox" disabled={!session || preview}
                checked={session?.checkpoints[node.id] === true}
                onChange={event => dispatch({ type: "confirm", nodeId: node.id, checked: event.target.checked })} />
              {text.confirmResult}
            </label>
          )}
          {session && !preview && (node.type === "action" || node.type === "checkpoint") && <>
            {!ready && <p className="workspace-hint" id="workflow-gate-help">{gateHelp}</p>}
            {(required.length > 0 || node.type === "checkpoint") && <output className="sr-only">{ready ? text.ready : ""}</output>}
            {/* Stays focusable while locked, so its reason can be found by keyboard. */}
            <button type="button" className="button primary" aria-disabled={!ready}
              aria-describedby={ready ? undefined : "workflow-gate-help"}
              onClick={() => { if (ready) dispatch({ type: "complete", nodeId: node.id }); }}>{text.complete}</button>
          </>}
          {unsaved && session && <div className="workspace-unsaved" ref={unsavedBox}>
            <output>{warning}</output>
            {canRetry && !diverged && <button type="button" className="button" onClick={() => settle(retry)}>{text.retrySave}</button>}
            {diverged && <div className="completion-links">
              <button type="button" className="button" onClick={() => {
                if (window.confirm(diverged === "deleted" ? text.confirmDiscard : text.confirmUseStored)) settle(useStored);
              }}>{diverged === "deleted" ? text.discard : text.useStored}</button>
              <button type="button" className="button" onClick={() => {
                if (diverged === "deleted" || window.confirm(text.confirmKeep)) settle(keepMine);
              }}>{text.keep}</button>
            </div>}
          </div>}
          {(previousStep || nextStep) && (
            <nav className="step-nav" aria-label={text.steps}>
              {previousStep && <button type="button" className="button" onClick={() => inspect(previousStep.id)}>
                <span aria-hidden="true">← </span>{text.previous}<small>{previousStep.label}</small>
              </button>}
              {nextStep && <button type="button" className="button step-next" onClick={() => inspect(nextStep.id)}>
                {session ? text.next : text.readAhead}<span aria-hidden="true"> →</span><small>{nextStep.label}</small>
              </button>}
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
