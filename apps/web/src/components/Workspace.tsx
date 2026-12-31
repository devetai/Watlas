import { Strip } from "@watlas/design-system/cartography/strip";
import { DashList } from "@watlas/design-system/components/dash-list";
import { Button, ButtonLink } from "@watlas/design-system/primitives/button";
import { ConfirmDialog } from "@watlas/design-system/primitives/confirm-dialog";
import { Dialog } from "@watlas/design-system/primitives/dialog";
import { DialogHead } from "@watlas/design-system/primitives/dialog-head";
import { Icon } from "@watlas/design-system/primitives/icon";
import { Notice } from "@watlas/design-system/primitives/notice";
import { Progress, type ProgressState } from "@watlas/design-system/primitives/progress";
import { WorkflowMap } from "@watlas/diagram/map";
import { routeStates } from "@watlas/diagram/states";
import { type Action, canComplete, nodeOf, pathRange, progressSummary, transition, wouldInvalidate } from "@watlas/workflow-core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "../i18n/locale";
import { workspaceTexts } from "../i18n/workspace";
import { unpackWorkspace } from "../lib/workspace-data";
import { useSession } from "./useSession";
import WorkflowAction from "./workflow/WorkflowAction";
import WorkflowDrawing from "./workflow/WorkflowDrawing";
import WorkflowTools from "./workflow/WorkflowTools";
import { More, NextOnPath } from "./workspace/Finish";
import { type Overview, readOverview } from "./workspace/overview";
import { Place } from "./workspace/Place";
import { Step } from "./workspace/Step";
import { missingOf, Todo } from "./workspace/Todo";
import { returnToPlace, useStepPlace, WORKSPACE } from "./workspace/useStepPlace";
import "@watlas/design-system/patterns/workspace.css";

type Props = {
  locale: Locale;
  /** The workflow with its texts, packed. */
  data: string;
};
/** phone: one column. tablet: step and what to do. desk: also the map. */
type Room = "phone" | "tablet" | "desk";
type Question = { text: string; yes: string; act: () => void };

export default function Workspace({ locale, data }: Props) {
  const text = workspaceTexts[locale];
  const { workflow, content } = useMemo(() => unpackWorkspace(data), [data]);
  const heading = useRef<HTMLHeadingElement>(null);
  const todo = useRef<HTMLElement>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [{ outputs, next, related }, setOverview] = useState<Overview>({ outputs: [], related: [] });
  const [failed, setFailed] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);

  /** After every change of the step. The page moves only if the title is out of sight, and then to its top: count and way stand above the title. */
  const focusStep = useCallback(() => {
    requestAnimationFrame(() => {
      const title = heading.current;
      // The overview is shown.
      if (!title?.getClientRects().length) return;
      const { top, bottom } = title.getBoundingClientRect();
      title.focus({ preventScroll: true });
      if (top < 8 || bottom > innerHeight * .75) document.querySelector(WORKSPACE)?.scrollIntoView({ block: "start" });
    });
  }, []);
  const known = useCallback((id: string) => workflow.nodes.some(node => node.id === id), [workflow]);
  const { step, map, open, openMap, closeMap } = useStepPlace(known, focusStep);
  // A question about progress that another tab has just changed is no longer the right one.
  const external = () => { setQuestion(null); open(null); };
  const { session, requiresReset, warning, notice, unsaved, diverged, canRetry, save, retry, keepMine, useStored, begin } = useSession(workflow, external, locale);

  useLayoutEffect(() => {
    const [phone, desk] = [matchMedia("(max-width: 47.99rem)"), matchMedia("(min-width: 75rem)")];
    const sync = () => {
      setRoom(phone.matches ? "phone" : desk.matches ? "desk" : "tablet");
      if (desk.matches) closeMap();
    };
    sync();
    setOverview(readOverview());
    for (const media of [phone, desk]) media.addEventListener("change", sync);
    return () => { for (const media of [phone, desk]) media.removeEventListener("change", sync); };
  }, [closeMap]);

  const now = session?.activeNodeId ?? workflow.entryNode;
  const view = step ?? now;
  const preview = view !== now;
  const node = nodeOf(workflow, view);
  const finished = session?.status === "completed";
  const show = (id: string | null) => {
    open(id === now ? null : id, true);
    focusStep();
  };

  // A followed link leads to the step. Reload and Back return the reader to where they were.
  const shown = room !== null;
  useEffect(() => {
    if (!shown) return;
    const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (location.hash !== WORKSPACE) return;
    if (visit?.type === "navigate") focusStep();
    else {
      heading.current?.focus({ preventScroll: true });
      returnToPlace();
    }
  }, [shown, focusStep]);

  // The browser gives the focus back when the map closes, but takes it to the place of the fragment when Back closed it.
  const strip = useRef<HTMLButtonElement>(null);
  const covered = useRef(false);
  useEffect(() => {
    if (covered.current && !map) requestAnimationFrame(() => {
      if (document.activeElement === document.body || document.activeElement?.id === WORKSPACE.slice(1)) strip.current?.focus({ preventScroll: true });
    });
    covered.current = map;
  }, [map]);

  // The bar of a phone leaves when the thing it leads to is on screen.
  const [near, setNear] = useState(false);
  const phone = room === "phone";
  useEffect(() => {
    if (!phone || !todo.current) return;
    const observer = new IntersectionObserver(entries => setNear(!!entries.at(-1)?.isIntersecting), { rootMargin: "0px 0px -96px" });
    observer.observe(todo.current);
    return () => observer.disconnect();
  }, [phone]);

  // The drawing of the overview is static until there is something to show in it.
  const drawn = useRef(false);
  drawn.current ||= !!session;

  function restart() {
    const act = () => {
      setFailed(false);
      begin();
      open(null);
      if (location.hash === WORKSPACE) focusStep();
      // Brings the workspace on screen; the step takes the focus when it is there.
      else location.hash = WORKSPACE;
    };
    if (requiresReset) setQuestion({ text: text.confirmReset, yes: text.yes.reset, act });
    else if (session) setQuestion({ text: text.confirmRestart(finished), yes: text.yes.reset, act });
    else act();
  }

  function dispatch(action: Action) {
    if (!session) return;
    const act = () => {
      let result: typeof session;
      try {
        result = transition(workflow, session, action);
      } catch {
        setFailed(true);
        return;
      }
      setFailed(false);
      const saved = save(result);
      open(null);
      if (!saved || action.type === "choose" || action.type === "complete") focusStep();
    };
    if (action.type !== "choose" || !wouldInvalidate(workflow, session, action.nodeId, action.optionId)) return act();
    const option = nodeOf(workflow, action.nodeId).options?.find(({ id }) => id === action.optionId);
    const done = session.completedNodeIds;
    setQuestion({ text: text.confirmBranch(option?.label, done.length - done.indexOf(action.nodeId) - 1, finished), yes: text.yes.change, act });
  }

  const unsavedBox = useRef<HTMLOutputElement>(null);
  /** The buttons that settle unsaved work disappear with the problem. */
  function settle(action: () => boolean) {
    if (!action()) {
      // A failed choice is replaced by the retry button: keep the reader's place.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) unsavedBox.current?.querySelector("button")?.focus({ preventScroll: true });
      });
      return;
    }
    open(null);
    focusStep();
  }

  // Real words and a way back until the script is ready. The room keeps the end of the page where it will be.
  if (!room) return (
    <section className="workspace workspace-loading" aria-label={text.region} aria-busy="true">
      <p className="workspace-head">{`${text.preparing} `}<a href="#workflow-overview">{text.about}</a></p>
    </section>
  );

  const summary = session && progressSummary(workflow, session);
  const count = !summary ? text.notStarted
    : summary.total === null ? `${text.done(summary.completed)}. ${text.range(summary.range)}` : text.progress(summary.completed, summary.total);
  const [least, most] = summary?.range ?? pathRange(workflow, {});
  const pieces = Array.from({ length: most }, (_, i): ProgressState => {
    const done = summary?.completed ?? 0;
    return i < done ? "done" : session && !finished && i === done ? "active" : i >= least ? "maybe" : "open";
  });
  const diagram = <WorkflowMap locale={locale} workflow={workflow} session={session} view={view} onPreview={show} overview={phone} />;

  const missing = missingOf(workflow, session, view);
  const toTodo = () => {
    todo.current?.scrollIntoView({ block: "start" });
    todo.current?.querySelector<HTMLElement>("input:enabled:not(:checked), .decision button")?.focus({ preventScroll: true });
  };
  const toUnsaved = () => {
    unsavedBox.current?.scrollIntoView({ block: "center" });
    unsavedBox.current?.querySelector("button")?.focus({ preventScroll: true });
  };
  /** The one next thing, for the bar of a phone. */
  const dock: [string, () => void] | null = diverged ? [text.toCopies, toUnsaved]
    : canRetry ? [text.retrySave, () => settle(retry)]
    : !session ? [requiresReset ? text.resetProgress : text.start, restart]
    : preview ? [finished ? text.backToResult : text.backToStep, () => show(null)]
    : finished ? null
    : canComplete(workflow, session, view) ? [text.complete, () => dispatch({ type: "complete", nodeId: view })]
    : [node.type === "decision" ? text.toChoice : text.toList(missing), toTodo];

  return (
    <section className="workspace" aria-label={text.region}>
      <header className="workspace-head">
        <h1>{workflow.title}</h1>
        <ButtonLink look="text" href="#workflow-overview">{text.about}</ButtonLink>
        {session && <Button look="text" icon="reset" onClick={restart}>{text.reset}</Button>}
        {room === "desk" ? <Progress label={text.progressBar} text={count} states={pieces} field={workflow.domain} /> : (
          <div>
            <p>{count}</p>
            <button ref={strip} type="button" className="workspace-strip" aria-haspopup="dialog" onClick={openMap}>
              <Strip graph={workflow} field={workflow.domain} states={routeStates(workflow, session)} width={phone ? 350 : 700} scale={phone ? .8 : 1} />
              <span className="button text"><Icon name="map" /><span>{text.openMap}</span></span>
            </button>
          </div>
        )}
        <output>
          {notice && <Notice compact onGround kind={notice === text.updated || notice === text.conflict ? "warning" : "info"}>{notice}</Notice>}
          {warning && !unsaved && <Notice compact onGround kind="warning">{warning}</Notice>}
        </output>
        {failed && <div><Notice compact onGround kind="error">{text.failed}</Notice></div>}
      </header>
      <div className="workspace-body">
        {room === "desk" && (
          <div className="workspace-map">
            <Button look="plain" className="skip" onClick={focusStep}>{text.skipMap}</Button>
            {diagram}
          </div>
        )}
        <Step {...{ locale, workflow, session, view, preview, outputs, heading }} blocks={content[view] ?? []} onShow={show} />
        <div className="workspace-side">
          <section className="workspace-todo" ref={todo} aria-label={text.todo}>
            {finished && !preview
              ? next && <NextOnPath locale={locale} link={next} />
              : <Todo key={`${view} ${session?.completedNodeIds.length}`} {...{ locale, workflow, session, view, preview }} damaged={requiresReset} onAct={dispatch} onBegin={restart} />}
            <output ref={unsavedBox}>
              {unsaved && (
                <Notice compact onGround kind="warning" actions={diverged ? (
                  <>
                    <Button look="text" onClick={() => setQuestion(diverged === "deleted"
                      ? { text: text.confirmDiscard, yes: text.yes.discard, act: () => settle(useStored) }
                      : { text: text.confirmUseStored, yes: text.yes.useStored, act: () => settle(useStored) })}>{diverged === "deleted" ? text.discard : text.useStored}</Button>
                    <Button look="text" onClick={() => {
                      if (diverged === "deleted") settle(keepMine);
                      else setQuestion({ text: text.confirmKeep, yes: text.yes.keep, act: () => settle(keepMine) });
                    }}>{text.keep}</Button>
                  </>
                ) : canRetry && <Button look="text" icon="reset" onClick={() => settle(retry)}>{text.retrySave}</Button>}>{warning}</Notice>
              )}
            </output>
          </section>
          {finished && !preview && <More locale={locale} related={related} />}
          {node.type !== "end" && outputs.length > 0 && <section className="workspace-extra"><h3>{text.results}</h3><DashList items={outputs} /></section>}
        </div>
      </div>
      {phone && dock && (
        <div className="workspace-dock" data-near={near || undefined}>
          {unsaved && <p>{text.notSaved}</p>}
          <Button onClick={dock[1]}>{dock[0]}</Button>
        </div>
      )}
      <Dialog open={map && room !== "desk"} screen label={text.map} onClose={closeMap}>
        <DialogHead title={`${text.map} · ${count}`} closeLabel={text.closeMap} onClose={closeMap} />
        <div className="workspace-dialog">{diagram}</div>
      </Dialog>
      {/* In the body: the question also comes from the overview, where the workspace is not shown. */}
      {createPortal(
        <ConfirmDialog open={!!question} title={question?.text ?? ""} action={question?.yes ?? ""} cancel={text.cancel} onConfirm={() => question?.act()} onClose={() => setQuestion(null)} />,
        document.body,
      )}
      <Place id="workflow-action">
        <WorkflowAction locale={locale} state={requiresReset ? "reset" : finished ? "completed" : session ? "active" : "new"} at={session ? nodeOf(workflow, now).label : undefined} count={count} onStart={restart} />
      </Place>
      <Place id="workflow-tools"><WorkflowTools locale={locale} id={workflow.id} title={workflow.title} /></Place>
      {drawn.current && <Place id="workflow-drawing"><WorkflowDrawing locale={locale} workflow={workflow} session={session} /></Place>}
    </section>
  );
}
