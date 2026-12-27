import { type ReactNode, type SubmitEvent, useEffect, useRef, useState } from "react";
import {
  type CatalogData, type Filters, TAXONOMY,
  parseFilters, serializeFilters, filterWorkflows
} from "@watlas/search";
import DiscoveryList from "./DiscoveryList";
import { dataClient } from "../lib/data-client";
import { exploreDestination, exploreRedirect, hasActiveFilters, paginateExplore, parseExplorePage } from "../lib/explore";
import { useDiscoverySearch } from "./useDiscoverySearch";

type CatalogState = { source: unknown; attempt: number; catalog?: CatalogData };

/** Loads the shared catalog when enabled. A new source asks again: after a
 * keyword search that is the catalog the search itself used, which may be newer
 * than one loaded earlier; after a failure it is a fresh request. */
function useCatalog(enabled: boolean, source: unknown) {
  const [state, setState] = useState<CatalogState>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    dataClient.catalog().then(
      catalog => { if (active) setState({ source, attempt, catalog }); },
      () => { if (active) setState({ source, attempt }); },
    );
    return () => { active = false; };
  }, [enabled, source, attempt]);
  const settled = enabled && state?.attempt === attempt && state.source === source ? state : undefined;
  return { catalog: settled?.catalog, failed: !!settled && !settled.catalog, retry: () => setAttempt(value => value + 1) };
}

const prefetchCatalog = () => { void dataClient.catalog().catch(() => {}); };

const sameFilters = (a: Filters, b: Filters) => serializeFilters(a).toString() === serializeFilters(b).toString();

type Option = { id: string; label: string; domain?: string };

function Facet({ label, name, value, options, onChange, disabled }: {
  label: string; name: string; value: string; options: readonly Option[];
  onChange: (name: string, value: string) => void; disabled: boolean;
}) {
  const render = (items: readonly Option[]) => items.map(option => <option key={option.id} value={option.id}>{option.label}</option>);
  return (
    <label className="facet">
      {label}
      <select name={name} value={value} disabled={disabled} onChange={event => onChange(name, event.target.value)}>
        <option value="">Tất cả</option>
        {name === "topic" && new Set(options.map(({ domain }) => domain)).size > 1
          ? TAXONOMY.domains.map(({ id, label }) => <optgroup key={id} label={label}>{render(options.filter(({ domain }) => domain === id))}</optgroup>)
          : render(options)}
      </select>
    </label>
  );
}

/** Browsing without filters is static HTML (children); the island only takes
 * over the results once a filter needs data. */
export default function Explore({ initialDomain = "", page: routePage, total, children }: {
  initialDomain?: string;
  page: number;
  total: number;
  children?: ReactNode;
}) {
  const initial = parseFilters(new URLSearchParams(initialDomain ? { domain: initialDomain } : {}));
  const [applied, setApplied] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [ready, setReady] = useState(false);
  const [requestedPage, setRequestedPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const filtering = hasActiveFilters(applied, initialDomain);
  const search = useDiscoverySearch(applied.q);
  const { catalog, failed: catalogFailed, retry: retryCatalog } = useCatalog(
    filtering && search.status === "ready", applied.q ? search.results : applied
  );

  useEffect(() => {
    function fromUrl() {
      const params = new URLSearchParams(window.location.search);
      const requested = parseExplorePage(params.get("page"));
      if (initialDomain) params.set("domain", initialDomain);
      const filters = parseFilters(params);
      const redirect = exploreRedirect(filters, requested, { domain: initialDomain, page: routePage, total });
      if (redirect) {
        window.location.replace(redirect);
        return;
      }
      // Keep the same object when nothing changed: a page restored by the browser
      // must not rebuild its results and drop focus from the entry just visited.
      setApplied(previous => sameFilters(previous, filters) ? previous : filters);
      setDraft(filters);
      setRequestedPage(requested);
      setReady(true);
    }
    // A page restored from the back/forward cache keeps the draft that led away.
    function restored(event: PageTransitionEvent) { if (event.persisted) fromUrl(); }
    fromUrl();
    window.addEventListener("popstate", fromUrl);
    window.addEventListener("pageshow", restored);
    return () => {
      window.removeEventListener("popstate", fromUrl);
      window.removeEventListener("pageshow", restored);
    };
  }, [initialDomain, routePage, total]);

  // The domain links are static; keep the other filters when one is followed.
  useEffect(() => {
    const links = document.querySelectorAll<HTMLAnchorElement>(".domain-links a");
    links.forEach((link, index) => {
      const domain = index ? TAXONOMY.domains[index - 1]?.id ?? "" : "";
      const topic = !domain || TAXONOMY.topics.some(item => item.id === applied.topic && item.domain === domain) ? applied.topic : "";
      link.href = exploreDestination({ ...applied, domain, topic });
    });
  }, [applied]);

  function change(name: string, value: string) {
    setDraft(previous => {
      const next = { ...previous, [name]: value };
      if (name === "domain" && value && !TAXONOMY.topics.some(topic =>
        topic.id === next.topic && topic.domain === value
      )) next.topic = "";
      return next;
    });
  }

  function apply(next: Filters) {
    const filters = parseFilters(serializeFilters(next));
    const path = exploreDestination(filters);
    // Domain changes navigate to the corresponding static route, keeping its
    // heading, canonical domain links and document title in sync with filters.
    if (new URL(path, window.location.origin).pathname !== window.location.pathname) {
      window.location.assign(path);
      return;
    }
    if (path !== window.location.pathname + window.location.search) window.history.pushState(null, "", path);
    setApplied(filters);
    setDraft(filters);
    setRequestedPage(1);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    closeAdvanced(event.currentTarget);
    apply(draft);
  }

  function clear() {
    apply(parseFilters(new URLSearchParams()));
    // The control that was pressed may be gone.
    resultsHeading.current?.focus();
  }

  function removeFilter(name: keyof Filters) {
    // A topic belongs to its domain, so it cannot outlive it.
    apply({ ...applied, [name]: "", ...(name === "domain" ? { topic: "" } : {}) });
    resultsHeading.current?.focus();
  }

  function closeAdvanced(form: HTMLFormElement | null) {
    const details = form?.querySelector("details[open]");
    if (!details) return;
    // Closing a native disclosure must not strand focus in a hidden control.
    if (details.contains(document.activeElement)) details.querySelector("summary")?.focus();
    details.removeAttribute("open");
    document.activeElement?.scrollIntoView({ block: "nearest" });
  }

  const topics = TAXONOMY.topics.filter(topic => !draft.domain || topic.domain === draft.domain);
  const advancedFacets = [
    { name: "domain", label: "Lĩnh vực", options: TAXONOMY.domains },
    { name: "topic", label: "Chủ đề", options: topics },
    { name: "difficulty", label: "Độ khó", options: TAXONOMY.difficulties },
    { name: "intent", label: "Mục đích", options: TAXONOMY.intents },
    { name: "duration", label: "Thời lượng", options: TAXONOMY.durations },
    { name: "tool", label: "Công cụ", options: TAXONOMY.tools },
  ] as const;
  const draftCount = advancedFacets.filter(facet => draft[facet.name]).length;
  // Keep applied constraints visible even when the advanced controls are closed.
  // Use unfiltered topics here because the draft domain may differ from applied.
  const appliedLabels = advancedFacets.flatMap(facet => {
    const options: readonly Option[] = facet.name === "topic" ? TAXONOMY.topics : facet.options;
    const option = options.find(item => item.id === applied[facet.name]);
    // The heading and the links above already name the domain of this route.
    if (facet.name === "domain" && !filtering) return [];
    return option ? [{ name: facet.name as keyof Filters, text: `${facet.label}: ${option.label}` }] : [];
  });
  if (applied.q) appliedLabels.unshift({ name: "q", text: `Từ khóa: “${applied.q}”` });
  const failed = filtering && (search.status === "error" || catalogFailed);
  const waiting = filtering && !failed && !catalog;
  const matched = applied.q ? search.results.filter(document => document.kind === "workflow").map(document => document.slug) : undefined;
  const results = catalog ? filterWorkflows(catalog.workflows, applied, matched) : [];
  const pagination = paginateExplore(results, requestedPage);

  function retry() {
    if (search.status === "error") search.retry(); else retryCatalog();
    // The retry button disappears while loading; keep focus in the results.
    resultsHeading.current?.focus();
  }

  function changePage(page: number) {
    // A directly visited generic route may already have domain=... in its
    // query. Paging never switches the server-rendered route via pushState.
    // Keep that domain in the generic query, preserving heading and metadata.
    const path = exploreDestination(applied, page, !initialDomain);
    if (path !== window.location.pathname + window.location.search) window.history.pushState(null, "", path);
    setRequestedPage(page);
    // Previous/next can become disabled at a boundary. Move focus to the
    // results heading, which also scrolls to the newly shown page.
    resultsHeading.current?.focus();
  }

  return (
    <div className="explore">
      <form className="discovery-filters" data-pending={!ready ? "" : undefined} aria-label="Bộ lọc workflow" onSubmit={submit} onFocus={prefetchCatalog} onPointerDown={prefetchCatalog}>
        <label htmlFor="explore-query">Từ khóa</label>
        <input id="explore-query" name="q" type="search" disabled={!ready} value={draft.q} maxLength={200} onChange={event => change("q", event.target.value)} placeholder="Tìm workflow…" />
        <details className="advanced-filters">
          <summary>Bộ lọc nâng cao{draftCount > 0 && ` (${draftCount} đã chọn)`}</summary>
          <div className="facet-grid">
            {advancedFacets.map(facet => <Facet key={facet.name} label={facet.label} name={facet.name} value={draft[facet.name]} options={facet.options} onChange={change} disabled={!ready} />)}
          </div>
        </details>
        <div className="filter-actions">
          <button className="button primary" type="submit" disabled={!ready}>Áp dụng bộ lọc</button>
          <button className="button" type="button" disabled={!ready} onClick={event => {
            closeAdvanced(event.currentTarget.form);
            apply(parseFilters(new URLSearchParams()));
          }}>Xóa bộ lọc</button>
        </div>
      </form>
      <section className="explore-results" aria-labelledby="explore-results-title" aria-busy={waiting}>
        <h2 id="explore-results-title" ref={resultsHeading} tabIndex={-1}>Workflow phù hợp</h2>
        {appliedLabels.length > 0 && <div className="applied-filters">
          {appliedLabels.map(({ name, text }) => (
            <button key={name} type="button" className="button" aria-label={`Bỏ lọc ${text}`} onClick={() => removeFilter(name)}>{text}</button>
          ))}
        </div>}
        {failed ? (
          <div>
            <p role="alert">Không tải được dữ liệu để lọc. Hãy thử lại hoặc xóa bộ lọc để tiếp tục duyệt.</p>
            <button className="button" type="button" onClick={retry}>Thử lại</button>
            <button className="button quiet" type="button" onClick={() => location.reload()}>Tải lại trang</button>
          </div>
        ) : (
          <output className="result-count">{waiting ? "Đang tải kết quả…" : `${filtering ? results.length : total} workflow`}</output>
        )}
        {!filtering && children}
        {catalog && (
          <>
            <DiscoveryList workflows={pagination.workflows} empty={<>
              <p>Không có workflow phù hợp với bộ lọc. Hãy bỏ bớt điều kiện ở trên hoặc xem lại toàn bộ thư viện.</p>
              <button type="button" className="button" onClick={clear}>Xem tất cả workflow</button>
            </>} />
            {pagination.totalPages > 1 && (
              <nav aria-label="Trang kết quả" className="explore-pagination">
                <button type="button" className="button" disabled={pagination.page === 1}
                  onClick={() => changePage(pagination.page - 1)}>Trang trước</button>
                <output>Trang {pagination.page}/{pagination.totalPages}</output>
                <button type="button" className="button" disabled={pagination.page === pagination.totalPages}
                  onClick={() => changePage(pagination.page + 1)}>Trang sau</button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
