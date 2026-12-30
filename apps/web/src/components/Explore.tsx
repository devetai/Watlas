import { Fragment, type KeyboardEvent, type MouseEvent, type ReactNode, type SubmitEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type CatalogData, type Filters, TAXONOMY, taxonomyFor, parseFilters, serializeFilters, filterWorkflows } from "@watlas/search";
import { BookmarkButton } from "@watlas/design-system/components/bookmark-button";
import { ErrorState } from "@watlas/design-system/components/error-state";
import { FieldNav } from "@watlas/design-system/components/field-nav";
import { SortButton } from "@watlas/design-system/components/workflow-table";
import { Button } from "@watlas/design-system/primitives/button";
import { Chip } from "@watlas/design-system/primitives/chip";
import { Empty } from "@watlas/design-system/primitives/empty";
import { Loading } from "@watlas/design-system/primitives/loading";
import { Notice } from "@watlas/design-system/primitives/notice";
import { Pagination } from "@watlas/design-system/primitives/pagination";
import { SearchField } from "@watlas/design-system/primitives/search-field";
import { Select } from "@watlas/design-system/primitives/select";
import type { FieldId } from "@watlas/design-system/primitives/sign";
import { controlTexts } from "../i18n/controls";
import { exploreTexts } from "../i18n/explore";
import { type Locale, formatNumber, localePath } from "../i18n/locale";
import { dataClient } from "../lib/data-client";
import { type ExploreSort, exploreDestination, exploreRedirect, hasActiveFilters, paginateExplore, parseExplorePage, parseExploreSort, sortExplore } from "../lib/explore";
import { ExploreList } from "./explore/ExploreList";
import { useBookmarks } from "./useBookmarks";
import { useDiscoverySearch } from "./useDiscoverySearch";

type CatalogState = { source: unknown; attempt: number; catalog?: CatalogData };

/** Loads the shared catalog when enabled. A new source asks again: after a
 * keyword search that is the catalog the search itself used, which may be newer
 * than one loaded earlier; after a failure it is a fresh request. */
function useCatalog(locale: Locale, enabled: boolean, source: unknown) {
  const [state, setState] = useState<CatalogState>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    dataClient(locale).catalog().then(
      catalog => { if (active) setState({ source, attempt, catalog }); },
      () => { if (active) setState({ source, attempt }); },
    );
    return () => { active = false; };
  }, [locale, enabled, source, attempt]);
  const settled = enabled && state?.attempt === attempt && state.source === source ? state : undefined;
  return { catalog: settled?.catalog, failed: !!settled && !settled.catalog, retry: () => setAttempt(value => value + 1) };
}

const sameFilters = (a: Filters, b: Filters) => serializeFilters(a).toString() === serializeFilters(b).toString();

/** The press asks for another tab or window. */
const held = (event: Pick<MouseEvent, "ctrlKey" | "metaKey" | "shiftKey" | "altKey">) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

type Facet = Exclude<keyof Filters, "q">;
/** The field is chosen with the links above. */
const FACETS = ["topic", "difficulty", "intent", "duration", "tool"] as const;
const COLUMNS = ["title", "topic", "difficulty", "minutes"] as const;
/** Time after a letter until the search follows. */
const PAUSE = 250;

/** Browsing without filters is static HTML (children, and the introduction of a field); the island takes
 * over the results once a filter or an order needs data. */
export default function Explore({ locale, initialDomain = "", page: routePage, counts, head, intro, children }: {
  locale: Locale;
  initialDomain?: string;
  page: number;
  /** Workflows in the library and in each field, in the order of the taxonomy. */
  counts: readonly number[];
  /** Title of the page. */
  head?: ReactNode;
  /** Introduction of a field. It gives way to the results of a filter. */
  intro?: ReactNode;
  children?: ReactNode;
}) {
  const text = exploreTexts[locale];
  const taxonomy = taxonomyFor(locale);
  const total = counts[TAXONOMY.domains.findIndex(({ id }) => id === initialDomain) + 1] ?? 0;
  const prefetchCatalog = () => { void dataClient(locale).catalog().catch(() => {}); };
  const [applied, setApplied] = useState(() => parseFilters(new URLSearchParams(initialDomain ? { domain: initialDomain } : {})));
  const [words, setWords] = useState("");
  const [sort, setSort] = useState("");
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  /** The address the page came with is still the one that is shown. */
  const [arrived, setArrived] = useState(true);
  const [requestedPage, setRequestedPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const results = useRef<HTMLElement>(null);
  /** Column whose head was pressed. Its table may be replaced. */
  const pressed = useRef("");
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The words are still being typed: they change the last step of the history and add none. */
  const typing = useRef(false);
  const filtering = hasActiveFilters(applied, initialDomain);
  const active = filtering || sort !== "";
  const search = useDiscoverySearch(applied.q, locale);
  const { catalog: loaded, failed: catalogFailed, retry: retryCatalog } = useCatalog(
    locale, active && search.status === "ready", applied.q ? search.results : applied
  );
  /** The waiting state has been on the screen. It hides the footer, which would jump up when a short list follows the full one at once. */
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!active) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setWaited(true)); });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const catalog = waited ? loaded : undefined;

  useEffect(() => {
    function fromUrl() {
      clearTimeout(pause.current);
      typing.current = false;
      const params = new URLSearchParams(window.location.search);
      const requested = parseExplorePage(params.get("page"));
      const order = parseExploreSort(params.get("sort"));
      if (initialDomain) params.set("domain", initialDomain);
      const filters = parseFilters(params);
      const redirect = exploreRedirect(filters, requested, { domain: initialDomain, page: routePage, total }, locale, order);
      if (redirect) {
        window.location.replace(redirect);
        return;
      }
      // Keep the same object when nothing changed: a page restored by the browser
      // must not rebuild its results and drop focus from the entry just visited.
      setApplied(previous => sameFilters(previous, filters) ? previous : filters);
      setWords(filters.q);
      setSort(order);
      setRequestedPage(requested);
      setReady(true);
    }
    // A page restored from the back/forward cache keeps the words that led away.
    function restored(event: PageTransitionEvent) { if (event.persisted) fromUrl(); }
    function back() {
      setArrived(false);
      fromUrl();
    }
    fromUrl();
    window.addEventListener("popstate", back);
    window.addEventListener("pageshow", restored);
    return () => {
      clearTimeout(pause.current);
      window.removeEventListener("popstate", back);
      window.removeEventListener("pageshow", restored);
    };
  }, [initialDomain, routePage, total, locale]);

  function show(next: Filters, { page = 1, order = sort, replace = false } = {}) {
    clearTimeout(pause.current);
    const filters = parseFilters(serializeFilters(next));
    // The generic page may hold domain=... in its query. Neither paging nor sorting leaves it.
    const stay = !initialDomain && filters.domain === applied.domain;
    const path = exploreDestination(filters, page, stay, locale, order);
    // Another field has its own page, with its own heading, canonical address and title.
    if (new URL(path, window.location.origin).pathname !== window.location.pathname) {
      window.location.assign(path);
      return;
    }
    if (path !== window.location.pathname + window.location.search) window.history[replace ? "replaceState" : "pushState"](null, "", path);
    setApplied(previous => sameFilters(previous, filters) ? previous : filters);
    setSort(order);
    setRequestedPage(page);
    setArrived(false);
  }

  function change(more: Partial<Filters>, order = sort) {
    typing.current = false;
    // Words that wait for the pause belong to the search as well.
    show({ ...applied, q: words, ...more }, { order });
  }

  function find(value: string) {
    clearTimeout(pause.current);
    if (value.trim() === applied.q) return;
    show({ ...applied, q: value }, { replace: typing.current });
    typing.current = true;
  }

  function type(value: string, composing: boolean) {
    setWords(value);
    clearTimeout(pause.current);
    // Page 2 has an address of its own: the search leaves it, which must not happen between two letters.
    if (composing || routePage > 1) return;
    pause.current = setTimeout(() => find(value), PAUSE);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    find(words);
    typing.current = false;
  }

  /** The control that was pressed may be gone. */
  const toResults = () => resultsHeading.current?.focus();

  function clear() {
    setWords("");
    typing.current = false;
    show(parseFilters(new URLSearchParams()), { order: "" });
    toResults();
  }

  function remove(name: keyof Filters) {
    if (name === "q") setWords("");
    // A topic belongs to its field, so it cannot outlive it.
    change({ ...(name === "q" ? { q: "" } : { [name]: "" }), ...(name === "domain" ? { topic: "" } : {}) });
    toResults();
  }

  function sortBy(column: string) {
    pressed.current = column;
    change({}, sort === column ? `-${column}` : sort === `-${column}` ? "" : column);
  }
  /** The head that was pressed is gone with its table, the static or the sorted one: the same one of the new table takes the focus. */
  const refocus = useCallback(() => {
    if (pressed.current && document.activeElement === document.body) results.current?.querySelector<HTMLElement>(`[data-col="${pressed.current}"] button`)?.focus();
    pressed.current = "";
  }, []);
  useEffect(() => { if (catalog) refocus(); }, [catalog, refocus]);

  const optionsOf = (name: Facet) => name === "topic" ? taxonomy.topics : taxonomy[({ domain: "domains", difficulty: "difficulties", intent: "intents", duration: "durations", tool: "tools" } as const)[name]];
  const chosen = (["domain", ...FACETS] as const).flatMap(name => {
    const option = optionsOf(name).find(({ id }) => id === applied[name]);
    // The heading and the links above already name the field of this page.
    if (!option || (name === "domain" && initialDomain)) return [];
    return [{ name: name as keyof Filters, text: `${text.facets[name]}: ${option.label}` }];
  });
  if (applied.q) chosen.unshift({ name: "q", text: text.keyword(applied.q) });

  const failed = active && (search.status === "error" || catalogFailed);
  const waiting = active && !failed && !catalog;
  const matched = applied.q ? search.results.filter(document => document.kind === "workflow").map(document => document.slug) : undefined;
  const found = (filters: Filters) => catalog ? filterWorkflows(catalog.workflows, filters, filters.q ? matched : undefined) : [];
  const list = found(applied);
  const pagination = paginateExplore(sortExplore(list, sort, locale), requestedPage);
  const count = active ? list.length : total;
  const orders = COLUMNS.flatMap(column => ["", "-"].map(sign => ({ value: sign + column, label: `${text.heads[column]}, ${sign ? text.down : text.up}` })));
  /** Said after every act: another order or a filter with the same number has to be heard as well. */
  const news = [text.count(count), ...chosen.map(condition => condition.text), ...orders.filter(({ value }) => value === sort).map(({ label }) => label)].join(", ");

  /** The address drops a topic that the field does not have. */
  const inField = (domain: string): Filters => ({ ...applied, domain });
  const topicField = TAXONOMY.topics.find(({ id }) => id === applied.topic)?.domain;
  const fields = [{ id: "", label: text.all }, ...taxonomy.domains].map(({ id, label }, index) => ({
    // Words that wait for the pause go along.
    href: exploreDestination({ ...inField(id), q: words }, 1, false, locale, sort),
    name: label,
    // What the link will show. Unknown while the data are on their way. A field that does not have the topic drops it:
    // its number would be larger than that of all together.
    count: topicField && id && id !== topicField ? "" : !active ? formatNumber(locale, counts[index] ?? 0) : catalog ? formatNumber(locale, found(inField(id)).length) : failed ? "" : "…",
    ...(id && { field: id as FieldId }),
    ...(id === applied.domain && { current: routePage > 1 || active ? "location" as const : true }),
  }));

  // When nothing fits: the single conditions that are in the way.
  const ways = catalog && !list.length && chosen.length > 1
    ? chosen.map(condition => ({ ...condition, count: found({ ...applied, [condition.name]: "", ...(condition.name === "domain" && { topic: "" }) }).length })).filter(way => way.count > 0).sort((a, b) => b.count - a.count)
    : [];

  function leave(event: KeyboardEvent) {
    // Escape in an open list closes that list.
    if (event.key !== "Escape" || !open || event.target instanceof HTMLOptionElement) return;
    setOpen(false);
    results.current?.querySelector<HTMLElement>(".explore-toggle")?.focus();
  }

  function retry() {
    if (search.status === "error") search.retry(); else retryCatalog();
    // The retry button disappears while loading; keep focus in the results.
    toResults();
  }

  // Words that wait for the pause come before another page, built or not: their results have other pages.
  useEffect(() => {
    if (words.trim() === applied.q) return;
    const box = results.current;
    function first(event: Event) {
      if (held(event as PointerEvent) || !(event.target as Element).closest(".pages a")) return;
      event.preventDefault();
      event.stopPropagation();
      change({});
      toResults();
    }
    box?.addEventListener("click", first, true);
    return () => box?.removeEventListener("click", first, true);
  });

  function turn(event: MouseEvent, page: number) {
    if (held(event)) return;
    event.preventDefault();
    show(applied, { page });
    // The heading also scrolls to the start of the new page.
    toResults();
  }
  const pageHref = (page: number) => exploreDestination(applied, page, !initialDomain, locale, sort);
  const step = (page: number, label: string) => page >= 1 && page <= pagination.totalPages ? { href: pageHref(page), label } : undefined;

  const bookmarks = useBookmarks(locale);
  const save = (id: string, title: string) => (
    <BookmarkButton
      label={`${text.heads.save}: ${title}`}
      saved={bookmarks.ids.includes(id)}
      busy={!bookmarks.ready}
      lockedBy={bookmarks.locked ? "explore-saved" : undefined}
      onToggle={saved => bookmarks.save(id, saved)}
    />
  );

  return (
    <>
      <div className="wrap discovery-top" data-field={initialDomain || undefined}>
        <div className="grid discovery-head">
          <div className="discovery-title">{head}</div>
          <search className="discovery-search" aria-label={text.query}>
            <form onSubmit={submit} onFocus={prefetchCatalog} onPointerDown={prefetchCatalog}>
              <SearchField
                id="explore-query"
                name="q"
                label={text.query}
                hideLabel
                placeholder={text.placeholder}
                maxLength={200}
                disabled={!ready}
                value={words}
                onChange={event => type(event.target.value, (event.nativeEvent as InputEvent).isComposing)}
                onCompositionEnd={event => type(event.currentTarget.value, false)}
                onBlur={() => { typing.current = false; }}
              />
            </form>
          </search>
        </div>
        <div className="discovery-fields"><FieldNav label={text.domains} items={fields} /></div>
      </div>
      {/* It was drawn before the script knew of a filter in the address. Taking it away then would move the whole page. */}
      {(!active || arrived) && intro}
      <div className="sheet discovery-sheet">
        <section ref={results} className="wrap discovery-results" aria-label={text.results} aria-busy={waiting} data-open={open || undefined}>
          <fieldset className="discovery-tools" aria-label={text.form} disabled={!ready} onFocus={prefetchCatalog} onPointerDown={prefetchCatalog} onKeyDown={leave}>
            <Button look="plain" icon="filter" className="explore-toggle" aria-expanded={open} aria-controls="explore-facets" onClick={() => setOpen(!open)}>
              {text.filters(FACETS.filter(name => applied[name]).length)}
            </Button>
            <div id="explore-facets" className="explore-facets">
              {FACETS.map(name => (
                <Select
                  key={name}
                  label={text.facets[name]}
                  any={text.all}
                  value={applied[name]}
                  // The lists come with the script: without it they could not be used, and every page would carry them.
                  options={ready ? optionsOf(name).filter(option => !("domain" in option) || !applied.domain || option.domain === applied.domain).map(option => ({
                    value: option.id, label: option.label,
                    ...("domain" in option && !applied.domain && { group: taxonomy.domains.find(({ id }) => id === option.domain)?.label }),
                  })) : []}
                  onChange={event => change({ [name]: event.target.value })}
                />
              ))}
              <Button className="explore-show" onClick={() => { setOpen(false); toResults(); }}>{waiting || failed ? text.results : text.show(count)}</Button>
            </div>
            <Select
              className="explore-sort"
              label={text.sort}
              hideLabel
              any={applied.q ? text.best : text.library}
              value={sort}
              options={ready ? orders : []}
              onChange={event => change({}, event.target.value)}
            />
          </fieldset>
          {chosen.length > 0 && (
            <div className="discovery-tools explore-chips">
              {chosen.map(({ name, text: condition }) => <Chip key={name} removeLabel={text.remove(condition)} onClick={() => remove(name)}>{condition}</Chip>)}
              <Button look="text" onClick={clear}>{text.clear}</Button>
            </div>
          )}
          <h2 id="explore-results" ref={resultsHeading} tabIndex={-1}>{waiting || failed ? text.results : text.count(count)}</h2>
          <output className="said">{waiting ? text.loading : !failed && (active || !arrived) && news}</output>
          <output id="explore-saved">
            {bookmarks.warning && <Notice kind="warning" actions={bookmarks.damaged && <a href={localePath(locale, "my-workflows/")}>{controlTexts[locale].manage}</a>}>{bookmarks.warning}</Notice>}
          </output>
          {!active && <StaticRows locale={locale} save={save} onSort={sortBy} onPlaced={refocus}>{children}</StaticRows>}
          {waiting && <Loading lines={12}>{text.loading}</Loading>}
          {failed && (
            <ErrorState
              retry={{ label: text.retry, onPress: retry }}
              others={<><Button look="text" onClick={() => location.reload()}>{text.reload}</Button>{!chosen.length && <Button look="text" onClick={clear}>{text.clear}</Button>}</>}
            >
              {text.failed}
            </ErrorState>
          )}
          {catalog && !list.length && (
            <Empty title={text.none} actions={<Button look="plain" onClick={clear}>{text.showAll}</Button>}>
              {ways.length > 0 && ways.map(way => <Fragment key={way.name}>{text.without(way.count)} <Button look="text" onClick={() => remove(way.name)}>{way.text}</Button><br /></Fragment>)}
            </Empty>
          )}
          {catalog && list.length > 0 && (
            <>
              <ExploreList
                locale={locale}
                workflows={pagination.workflows}
                save={workflow => save(workflow.id, workflow.title)}
                onSort={sortBy}
                {...(sort && { sorted: { column: sort.replace("-", "") as ExploreSort, direction: sort.startsWith("-") ? "descending" as const : "ascending" as const } })}
              />
              {pagination.totalPages > 1 && (
                <Pagination
                  label={text.pages}
                  pages={Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map(page => ({
                    href: pageHref(page), number: String(page), label: text.position(page, pagination.totalPages), ...(page === pagination.page && { current: true }),
                  }))}
                  previous={step(pagination.page - 1, text.previous)}
                  next={step(pagination.page + 1, text.next)}
                  onNavigate={(event, href) => turn(event, parseExplorePage(new URL(href, location.origin).searchParams.get("page")))}
                />
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}

type Places = { heads: { column: ExploreSort; element: Element }[]; rows: { id: string; title: string; element: Element }[] };

/** The rows of the page as it was built. Only what needs the script is put into them: the order of the columns and the save buttons. */
function StaticRows({ locale, save, onSort, onPlaced, children }: {
  locale: Locale;
  save: (id: string, title: string) => ReactNode;
  onSort: (column: string) => void;
  /** The heads can be pressed. */
  onPlaced: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Places>();
  useEffect(() => {
    const heads = COLUMNS.flatMap(column => {
      const element = box.current?.querySelector(`thead [data-col="${column}"]`);
      element?.replaceChildren();
      return element ? [{ column, element }] : [];
    });
    const rows = [...box.current?.querySelectorAll("tbody tr") ?? []].flatMap(row => {
      const link = row.querySelector("a");
      const element = row.querySelector('[data-col="save"]');
      return link && element ? [{ id: link.pathname.split("/").at(-2) ?? "", title: link.text, element }] : [];
    });
    setPlaces({ heads, rows });
  }, []);
  useEffect(() => { if (places) onPlaced(); }, [places, onPlaced]);
  return (
    <div ref={box}>
      {children}
      {places?.heads.map(({ column, element }) => createPortal(<SortButton onClick={() => onSort(column)}>{exploreTexts[locale].heads[column]}</SortButton>, element, column))}
      {places?.rows.map(({ id, title, element }) => createPortal(save(id, title), element, id))}
    </div>
  );
}
