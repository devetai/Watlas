import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { Facts } from "@watlas/design-system/components/facts";
import { ProgressSummary } from "@watlas/design-system/components/progress-summary";
import { Button, ButtonLink } from "@watlas/design-system/primitives/button";
import { Skeleton } from "@watlas/design-system/primitives/loading";
import { type ComponentProps, type ComponentType, lazy, type ReactNode, type Ref, Suspense } from "react";
import { formatMinutes, type Locale, localePath } from "../../i18n/locale";
import { savedTexts } from "../../i18n/saved";
import type { DashboardWorkflow, WorkflowProgress } from "../../lib/bookmarks";
import { dataClient } from "../../lib/data-client";
import { placeOf } from "../../lib/place";
import type * as Drawings from "./drawings";
import type { Shown } from "./useDesk";

/** A picture that repeats what the words beside it say: until it is there, and when it does not come, still lines hold its room. */
const drawings = () => import("./drawings");
const nothing = () => null;
const LeadRoute = lazy(() => drawings().then(({ LeadRoute }) => ({ default: LeadRoute }), (): { default: ComponentType<ComponentProps<typeof Drawings.LeadRoute>> } => ({ default: nothing })));
const RouteStrip = lazy(() => drawings().then(({ RouteStrip }) => ({ default: RouteStrip }), (): { default: ComponentType<ComponentProps<typeof Drawings.RouteStrip>> } => ({ default: nothing })));

// Not from the taxonomy, which would add all its labels to this page.
const fields: Record<Locale, Record<DashboardWorkflow["domain"], string>> = {
  vi: { ai: "AI", development: "Development", "content-creation": "Content Creation" },
  en: { ai: "AI", development: "Development", "content-creation": "Content creation" },
};
/** A workflow without a translation opens in the language it has. */
const about = (locale: Locale, workflow: DashboardWorkflow) => localePath(workflow.lang ?? locale, `workflows/${workflow.id}/`);
export const workspaceOf = (locale: Locale, workflow: DashboardWorkflow) => `${about(locale, workflow)}#workflow-workspace`;

/** How far the reader is, as the engine counts it. A total that depends on a choice is a range. */
function countOf(locale: Locale, { completed, total, range }: WorkflowProgress) {
  const text = savedTexts[locale];
  return total === null ? `${text.done(completed)}. ${text.total(...range)}` : text.progress(completed, total);
}

/** The step where the reader is, by name, and what comes after it when only one step can. */
function stepsOf(locale: Locale, item: WorkflowProgress) {
  const names = dataClient(locale).stepNames(item.workflow.id, item.workflow.lang ?? locale);
  const { now, next, ends } = placeOf(item);
  return { now: names?.[now], next: next === undefined ? undefined : names?.[next], ends, choice: next === undefined };
}

/** The name of a step can be a question: then it has its own mark at the end. */
const stop = (name: string) => (/[?!]$/.test(name) ? " " : ". ");

export function WorkflowName({ locale, workflow, level: Level = "h3" }: { locale: Locale; workflow: DashboardWorkflow; level?: "h2" | "h3" }) {
  return <Level lang={workflow.lang}><a href={about(locale, workflow)}>{workflow.title}</a></Level>;
}

type Acts = { locale: Locale; item: Shown; onForget: (item: Shown) => void };

const Forget = ({ locale, item, onForget }: Acts) => {
  const text = savedTexts[locale];
  return <Button look="text" aria-label={text.forgetLabel(item.workflow.title)} onClick={() => onForget(item)}>{text.forget}</Button>;
};

/** The workflow of the last visit: the one thing to go on with. */
export function Lead({ headingRef, ...acts }: Acts & { headingRef: Ref<HTMLElement> }) {
  const { locale, item } = acts;
  const { workflow } = item;
  const text = savedTexts[locale];
  const steps = item.loading ? undefined : stepsOf(locale, item);
  return (
    <section className="desk-first" ref={headingRef} tabIndex={-1} aria-label={`${text.lead}: ${workflow.title}`} data-field={workflow.domain} data-loading={item.loading}>
      <div className="desk-lead">
        <div>
          <WorkflowName locale={locale} workflow={workflow} level="h2" />
          {item.loading ? <p className="desk-at muted">{text.loadingProgress}</p> : (
            <p className="desk-at">
              {steps?.now && <>{text.at} <em lang={workflow.lang}>{steps.now}</em>{stop(steps.now)}</>}
              {steps?.choice ? `${text.choice}. ` : steps?.ends ? `${text.after} ${text.ends}. ` : steps?.next && <>{text.after} <span lang={workflow.lang}>{steps.next}</span>{stop(steps.next)}</>}
              <span className="muted">{countOf(locale, item)}.</span>
            </p>
          )}
        </div>
        <div className="desk-act">
          <ButtonLink size="large" href={workspaceOf(locale, workflow)} iconEnd="next" aria-label={`${text.go}: ${workflow.title}`}>{text.go}</ButtonLink>
          <Forget {...acts} />
        </div>
      </div>
      <div className="desk-route">
        {item.loading ? <Skeleton lines={2} /> : <Suspense fallback={<Skeleton lines={2} />}><LeadRoute item={item} here={text.here} label={steps?.now ? `${text.at} ${steps.now}` : text.here} /></Suspense>}
      </div>
    </section>
  );
}

/** Another workflow under way. */
export function ActiveRow(acts: Acts) {
  const { locale, item } = acts;
  const { workflow } = item;
  const text = savedTexts[locale];
  const now = item.loading ? undefined : stepsOf(locale, item).now;
  return (
    <ProgressSummary
      title={workflow.title}
      href={about(locale, workflow)}
      lang={workflow.lang}
      field={workflow.domain}
      loading={item.loading}
      at={item.loading ? text.loadingProgress : now && <>{text.at} <em lang={workflow.lang}>{now}</em></>}
      strip={item.loading ? <Skeleton lines={1} /> : <Suspense fallback={<Skeleton lines={1} />}><RouteStrip item={item} /></Suspense>}
      count={item.loading ? "\u00a0" : countOf(locale, item)}
      actions={<>
        <ButtonLink look="plain" href={workspaceOf(locale, workflow)} aria-label={text.openLabel(text.resume, workflow.title)}>{text.resume}</ButtonLink>
        <Forget {...acts} />
      </>}
    />
  );
}

/** A row of the two indexes: name, one line of facts, and what stands at the end. */
function IndexRow({ locale, workflow, loading, children, end }: { locale: Locale; workflow: DashboardWorkflow; loading?: true | undefined; children: ReactNode; end?: ReactNode }) {
  return <li data-field={workflow.domain} data-loading={loading}><div><WorkflowName locale={locale} workflow={workflow} />{children}</div>{end}</li>;
}

/** A saved workflow. Being saved and being under way are two things: both can be true. */
export function SavedRow({ locale, workflow, item, onRemove }: { locale: Locale; workflow: DashboardWorkflow; item: Shown | undefined; onRemove: () => void }) {
  const text = savedTexts[locale];
  const state = item && (item.loading ? text.loadingProgress : item.status === "completed" ? text.finishedCard(item.completed) : countOf(locale, item));
  return (
    <IndexRow locale={locale} workflow={workflow} end={<BookmarkButton saved label={text.unsave(workflow.title)} onToggle={onRemove} />}>
      <Facts field={{ id: workflow.domain, name: fields[locale][workflow.domain] }}>
        {formatMinutes(locale, workflow.estimatedMinutes)}
        {workflow.difficulty && text.levels[workflow.difficulty]}
        {state && <a href={workspaceOf(locale, workflow)} aria-label={`${text.openLabel(item.status === "completed" ? text.review : text.resume, workflow.title)}, ${state}`}>{state}</a>}
      </Facts>
    </IndexRow>
  );
}

export function DoneRow(acts: Acts) {
  const { locale, item } = acts;
  const text = savedTexts[locale];
  return (
    <IndexRow locale={locale} workflow={item.workflow} loading={item.loading}>
      <p>
        <span>{item.loading ? text.loadingProgress : text.steps(item.completed)}</span>
        <a href={workspaceOf(locale, item.workflow)} aria-label={text.openLabel(text.review, item.workflow.title)}>{text.review}</a>
        <Forget {...acts} />
      </p>
    </IndexRow>
  );
}
