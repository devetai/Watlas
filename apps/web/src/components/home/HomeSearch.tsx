import { Button } from "@watlas/design-system/primitives/button";
import { SearchField } from "@watlas/design-system/primitives/search-field";
import { type ReactNode, type SubmitEvent, useEffect, useRef, useState } from "react";
import { type Locale, homePath, localePath } from "../../i18n/locale";
import { searchTexts } from "../../i18n/search";
import { dataClient } from "../../lib/data-client";
import { useDiscoverySearch } from "../useDiscoverySearch";
import { Latest } from "./Latest";
import { Results } from "./Results";

const pageSize = 10;
const nothing: readonly string[] = [];

export type HomeSearchProps = {
  locale: Locale;
  /** Number of workflows in this language. */
  total: number;
  /** Workflows of the library that this language does not have. */
  untranslated?: readonly string[];
  /** The sentence beside the field. */
  children?: ReactNode;
};

export default function HomeSearch({ locale, total, untranslated = nothing, children }: HomeSearchProps) {
  const text = searchTexts[locale];
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const search = useDiscoverySearch(query, locale);
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [all, setAll] = useState(false);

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

  // A link to the search of this page leads into the field itself.
  useEffect(() => {
    if (!ready) return;
    const anchor = `#${text.anchor}`;
    const focus = () => { if (location.hash === anchor) input.current?.focus(); };
    // The address may hold the anchor already: then a press changes nothing that could be heard.
    const press = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]")?.hash === anchor) setTimeout(focus);
    };
    focus();
    window.addEventListener("hashchange", focus);
    document.addEventListener("click", press);
    return () => {
      window.removeEventListener("hashchange", focus);
      document.removeEventListener("click", press);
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
    <>
      <div id={text.anchor} tabIndex={-1} className="grid editorial-start">
        <search className="editorial-action" aria-label={text.region}>
          <form action={localePath(locale, "explore/")} method="get" onSubmit={submit}>
            <fieldset disabled={!ready}>
              <SearchField
                ref={input}
                large
                id="global-query"
                name="q"
                label={text.find(total)}
                placeholder={text.placeholder}
                maxLength={200}
                value={draft}
                onFocus={dataClient(locale).prefetchSearch}
                onChange={event => {
                  setDraft(event.target.value);
                  if (event.target.value === "" && query) show("");
                }}
                action={<Button type="submit">{text.submit}</Button>}
              />
            </fieldset>
          </form>
        </search>
        {children}
      </div>
      {/* Present before any search: a live region added together with its text is often not read out. */}
      <output className="said">{query && (search.status === "ready" ? text.count(search.results.length, query) : search.status === "loading" ? text.searching : "")}</output>
      {!query && <Latest locale={locale} untranslated={untranslated} />}
      {query && (
        <Results
          locale={locale}
          query={query}
          status={search.status}
          results={search.results}
          limit={all ? search.results.length : pageSize}
          heading={heading}
          onAll={() => {
            setAll(true);
            history.replaceState({ ...history.state, all: true }, "");
            heading.current?.focus();
          }}
          onClear={clear}
          onRetry={() => {
            search.retry();
            heading.current?.focus();
          }}
        />
      )}
    </>
  );
}
