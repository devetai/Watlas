import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { taxonomyFor } from "@watlas/search";
import { type Locale, homePath, localePath } from "../i18n/locale";
import { searchTexts } from "../i18n/search";
import { dataClient } from "../lib/data-client";
import { unfinishedIds } from "../lib/progress";
import { readRecent, sortByRecent } from "../lib/recent";
import { useDiscoverySearch } from "./useDiscoverySearch";

const pageSize = 10;

/** The way back for someone who left a workflow half done. */
function Resume({ locale, untranslated }: { locale: Locale; untranslated: readonly string[] }) {
  const text = searchTexts[locale];
  const [ids, setIds] = useState<string[]>([]);
  const [titles, setTitles] = useState<ReadonlyMap<string, string>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const read = () => {
      try { setIds(sortByRecent(unfinishedIds(localStorage), id => id, readRecent(localStorage))); } catch { /* Nothing to resume without storage. */ }
    };
    read();
    window.addEventListener("pageshow", read);
    return () => window.removeEventListener("pageshow", read);
  }, []);
  const waiting = ids.length > 0;
  useEffect(() => {
    if (waiting) dataClient(locale).catalog().then(catalog => setTitles(new Map(catalog.workflows.map(({ id, title }) => [id, title]))), () => setFailed(true));
  }, [waiting, locale]);
  // Progress for a workflow the library no longer has leads nowhere.
  const known = titles ? ids.filter(id => titles.has(id)) : ids;
  const elsewhere = ids.filter(id => untranslated.includes(id)).length;
  const [latest] = known;
  // Only Vietnamese has every workflow. My workflows leads to the ones without a translation.
  if (waiting && (failed || elsewhere > 0 && !(titles && latest))) return <p className="resume"><a className="button" href={localePath(locale, "my-workflows/")}>{text.resumeAny}</a></p>;
  // In another language a page is promised only once the catalog names it.
  if (!latest || locale !== "vi" && !titles) return null;
  return (
    <p className="resume">
      <a className="button" href={localePath(locale, `workflows/${latest}/#workflow-workspace`)}>{text.resume(titles?.get(latest))}</a>
      <a href={localePath(locale, "my-workflows/")}>{text.unfinished(known.length + elsewhere)}</a>
    </p>
  );
}

const nothing: readonly string[] = [];

/** `untranslated`: workflows of the library that this language does not have. */
export default function GlobalSearch({ locale, untranslated = nothing }: { locale: Locale; untranslated?: readonly string[] }) {
  const text = searchTexts[locale];
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const search = useDiscoverySearch(query, locale);
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [all, setAll] = useState(false);
  const shown = all ? search.results : search.results.slice(0, pageSize);
  const count = text.count(search.results.length, query);

  const applied = useRef("");
  // The address holds the search, so Back, reload and a shared link repeat it.
  useEffect(() => {
    const fromUrl = () => {
      const q = (new URLSearchParams(location.search).get("q") ?? "").trim().slice(0, 200);
      // Links within the page land here too; they must not touch what is being typed.
      if (q === applied.current) return;
      setAll(history.state?.all === true);
      applied.current = q;
      setDraft(q);
      setQuery(q);
    };
    fromUrl();
    setReady(true);
    window.addEventListener("popstate", fromUrl);
    return () => window.removeEventListener("popstate", fromUrl);
  }, []);

  // The header link names a search, so it leads into the field itself.
  useEffect(() => {
    if (!ready) return;
    const focus = () => { if (location.hash === `#${text.anchor}`) input.current?.focus(); };
    const link = document.querySelector(`.main-nav a[href$="#${text.anchor}"]`);
    const again = () => setTimeout(focus);
    focus();
    window.addEventListener("hashchange", focus);
    link?.addEventListener("click", again);
    return () => {
      window.removeEventListener("hashchange", focus);
      link?.removeEventListener("click", again);
    };
  }, [ready, text]);

  function show(next: string) {
    const path = next ? `${homePath(locale)}?${new URLSearchParams({ q: next })}` : homePath(locale);
    if (next !== query) history.pushState(null, "", path);
    applied.current = next;
    setQuery(next);
    setAll(false);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    show(draft.trim());
  }

  function clear() {
    setDraft("");
    show("");
    input.current?.focus();
  }

  return (
    <div className="global-search">
      <search aria-label={text.region}><form action={localePath(locale, "explore/")} method="get" onSubmit={submit}>
        <label htmlFor="global-query">{text.label}</label>
        <div className="search-row">
          <input ref={input} id="global-query" disabled={!ready} name="q" type="search" value={draft} maxLength={200} placeholder={text.placeholder} onFocus={dataClient(locale).prefetchSearch} onChange={event => {
            setDraft(event.target.value);
            if (event.target.value === "" && query) show("");
          }} />
          <button className="button primary" type="submit" disabled={!ready}>{text.submit}</button>
        </div>
      </form></search>
      {/* Present before any search: a live region added together with its text is often not read out. */}
      <output className="sr-only">{query && (search.status === "ready" ? count : search.status === "loading" ? text.searching : "")}</output>
      <Resume locale={locale} untranslated={untranslated} />
      {query && (
        <section className="search-results global-search-results" aria-labelledby="search-title" data-failed={search.status === "error" ? "" : undefined} aria-busy={search.status === "loading"}>
          <div className="section-heading">
            <h2 id="search-title" ref={heading} tabIndex={-1}>{text.results}</h2>
            <button type="button" className="button quiet" onClick={clear}>{text.clear}</button>
          </div>
          {search.status === "loading" && <p className="result-count">{text.loading}</p>}
          {search.status === "error" && (
            <div>
              <p role="alert">{text.failed}</p>
              <button type="button" className="button" onClick={() => { search.retry(); heading.current?.focus(); }}>{text.retry}</button>
              {/* After a new release only a fresh page knows the current script names. */}
              <button className="button quiet" type="button" onClick={() => location.reload()}>{text.reload}</button>
            </div>
          )}
          {search.status === "ready" && (
            <>
              <p className="result-count">{count}{search.results.length > 0 && <> · <a href={`${localePath(locale, "explore/")}?${new URLSearchParams({q: query})}`}>{text.filter}</a></>}</p>
              {search.results.length > 0 ? (
                <ul className="document-list">
                  {shown.map(document => (
                    <li key={document.id}>
                      <a href={document.href}>
                        <div className="document-meta">{text.kinds[document.kind]}</div>
                        <strong>{document.title}</strong>
                        <p>{document.summary}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <div className="discovery-empty">
                <p>{text.none}</p>
                {taxonomyFor(locale).domains.map(({ id, label }) => <a key={id} className="button" href={localePath(locale, `explore/${id}/`)}>{label}</a>)}
              </div>}
              {shown.length < search.results.length && <button type="button" className="button" onClick={() => {
                setAll(true);
                history.replaceState({ all: true }, "");
                heading.current?.focus();
              }}>{text.showAll(search.results.length)}</button>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
