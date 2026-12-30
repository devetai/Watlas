import { type ExploreWorkflow, type SearchDocumentResult, taxonomyFor } from "@watlas/search";
import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { ErrorState } from "@watlas/design-system/components/error-state";
import { Facts } from "@watlas/design-system/components/facts";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import { Button, ButtonLink } from "@watlas/design-system/primitives/button";
import { Empty } from "@watlas/design-system/primitives/empty";
import { Loading } from "@watlas/design-system/primitives/loading";
import { Notice } from "@watlas/design-system/primitives/notice";
import { type RefObject, useEffect, useState } from "react";
import { controlTexts } from "../../i18n/controls";
import { type Locale, formatMinutes, localePath } from "../../i18n/locale";
import { searchTexts } from "../../i18n/search";
import { dataClient } from "../../lib/data-client";
import { useBookmarks } from "../useBookmarks";

type Props = {
  locale: Locale;
  query: string;
  status: "loading" | "ready" | "error";
  results: readonly SearchDocumentResult[];
  /** How many of them are shown. */
  limit: number;
  heading: RefObject<HTMLHeadingElement | null>;
  onAll: () => void;
  onClear: () => void;
  onRetry: () => void;
};

/** Everything the words match, best first: workflows, collections and guides in one list. */
export function Results({ locale, query, status, results, limit, heading, onAll, onClear, onRetry }: Props) {
  const text = searchTexts[locale];
  const { domains } = taxonomyFor(locale);
  const shown = results.slice(0, limit);
  return (
    <section className="home-results" aria-label={text.results} aria-busy={status === "loading"}>
      <div className="section-head">
        <h2 ref={heading} tabIndex={-1}>{status === "ready" ? text.count(results.length, query) : text.results}</h2>
        <Button look="text" icon="close" onClick={onClear}>{text.clear}</Button>
      </div>
      {status === "loading" && <Loading lines={6}>{text.loading}</Loading>}
      {status === "error" && (
        // After a new release only a fresh page knows the current script names.
        <ErrorState retry={{ label: text.retry, onPress: onRetry }} others={<Button look="text" onClick={() => location.reload()}>{text.reload}</Button>}>
          {text.failed}
        </ErrorState>
      )}
      {status === "ready" && (results.length === 0
        ? <Empty title={text.none} level="p" actions={domains.map(({ id, label }) => <ButtonLink key={id} look="plain" href={localePath(locale, `explore/${id}/`)}>{label}</ButtonLink>)} />
        : <>
            <p className="home-refine"><a href={`${localePath(locale, "explore/")}?${new URLSearchParams({ q: query })}`}>{text.filter}</a></p>
            <Found locale={locale} documents={shown} />
            {shown.length < results.length && <Button look="plain" onClick={onAll}>{text.showAll(results.length)}</Button>}
          </>)}
    </section>
  );
}

function Found({ locale, documents }: { locale: Locale; documents: readonly SearchDocumentResult[] }) {
  const text = searchTexts[locale];
  const { save, manage } = controlTexts[locale];
  const { domains, difficulties } = taxonomyFor(locale);
  const [facts, setFacts] = useState<ReadonlyMap<string, ExploreWorkflow>>();
  const bookmarks = useBookmarks(locale);
  // The search has this file already, so nothing is loaded for it.
  useEffect(() => {
    let active = true;
    dataClient(locale).catalog().then(({ workflows }) => { if (active) setFacts(new Map(workflows.map(workflow => [workflow.id, workflow]))); }, () => {});
    return () => { active = false; };
  }, [locale]);
  return (
    <>
      <output id="home-saved">
        {bookmarks.warning && <Notice kind="warning" actions={bookmarks.damaged && <a href={localePath(locale, "my-workflows/")}>{manage}</a>}>{bookmarks.warning}</Notice>}
      </output>
      <ol>
        {documents.map(document => {
          const workflow = document.kind === "workflow" ? facts?.get(document.slug) : undefined;
          return (
            <li key={document.id}>
              <WorkflowEntry
                split
                title={document.title}
                href={document.href}
                summary={document.summary}
                field={workflow?.domain}
                facts={workflow
                  ? <Facts field={{ id: workflow.domain, name: domains.find(({ id }) => id === workflow.domain)?.label ?? workflow.domain }}>
                      {formatMinutes(locale, workflow.estimatedMinutes)}
                      {difficulties.find(({ id }) => id === workflow.difficulty)?.label}
                    </Facts>
                  : <Facts>{text.kinds[document.kind]}</Facts>}
                save={workflow && (
                  <BookmarkButton
                    label={`${save}: ${document.title}`}
                    saved={bookmarks.ids.includes(workflow.id)}
                    busy={!bookmarks.ready}
                    lockedBy={bookmarks.locked ? "home-saved" : undefined}
                    onToggle={saved => bookmarks.save(workflow.id, saved)}
                  />
                )}
              />
            </li>
          );
        })}
      </ol>
    </>
  );
}
