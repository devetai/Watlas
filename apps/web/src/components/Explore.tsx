import { type SubmitEvent, useEffect, useRef, useState } from "react";
import {
  type ExploreWorkflow, type Filters, TAXONOMY,
  parseFilters, serializeFilters, filterWorkflows
} from "@watlas/search";
import DiscoveryList from "./DiscoveryList";
import { exploreDestination, paginateExplore, parseExplorePage } from "../lib/explore";
import { useDiscoverySearch } from "./useDiscoverySearch";

function readLocation() {
  const params = new URLSearchParams(window.location.search);
  const pathDomain = /^\/vi\/explore\/([^/]+)\/?$/.exec(window.location.pathname)?.[1];
  if (pathDomain) params.set("domain", pathDomain);
  return parseFilters(params);
}

type Option = { id: string; label: string };

function Facet({ label, name, value, options, onChange, disabled }: {
  label: string; name: string; value: string; options: readonly Option[];
  onChange: (name: string, value: string) => void; disabled: boolean;
}) {
  return (
    <label className="facet">
      {label}
      <select name={name} value={value} disabled={disabled} onChange={event => onChange(name, event.target.value)}>
        <option value="">Tất cả</option>
        {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </label>
  );
}

export default function Explore({ workflows, initialDomain = "" }: {
  workflows: readonly ExploreWorkflow[];
  initialDomain?: string;
}) {
  const initial = parseFilters(new URLSearchParams(initialDomain ? { domain: initialDomain } : {}));
  const [applied, setApplied] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [ready, setReady] = useState(false);
  const [requestedPage, setRequestedPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const search = useDiscoverySearch(applied.q);

  useEffect(() => {
    function fromUrl() {
      const filters = readLocation();
      setApplied(filters);
      setDraft(filters);
      setRequestedPage(parseExplorePage(new URLSearchParams(window.location.search).get("page")));
    }
    fromUrl();
    setReady(true);
    window.addEventListener("popstate", fromUrl);
    return () => window.removeEventListener("popstate", fromUrl);
  }, []);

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
    return option ? [`${facet.label}: ${option.label}`] : [];
  });
  const waiting = search.status === "loading";
  const failed = search.status === "error";
  const matched = applied.q ? search.results.filter(document => document.kind === "workflow").map(document => document.slug) : undefined;
  const results = filterWorkflows(workflows, applied, matched);
  const pagination = paginateExplore(results, requestedPage);
  // SSR (and no-script browsing) still includes every workflow link. Once
  // hydrated, only one page of ranked/filtered results is rendered.
  const visible = ready ? pagination.workflows : results;

  function changePage(page: number) {
    // A directly visited generic route may already have domain=... in its
    // query. Paging never switches the server-rendered route via pushState.
    // Keep that domain in the generic query, preserving heading and metadata.
    const path = exploreDestination(applied, page, window.location.pathname === "/vi/explore/");
    if (path !== window.location.pathname + window.location.search) window.history.pushState(null, "", path);
    setRequestedPage(page);
    // Previous/next can become disabled at a boundary. Move focus to the
    // results heading, which also scrolls to the newly shown page.
    resultsHeading.current?.focus();
  }

  return (
    <div className="explore">
      <form className="discovery-filters" data-pending={!ready ? "" : undefined} aria-label="Bộ lọc workflow" onSubmit={submit}>
        <label htmlFor="explore-query">Từ khóa</label>
        <input id="explore-query" name="q" type="search" disabled={!ready} value={draft.q} maxLength={200} onChange={event => change("q", event.target.value)} placeholder="Tìm workflow…" />
        <details className="advanced-filters">
          <summary>Bộ lọc nâng cao{draftCount > 0 && ` (${draftCount} đã chọn)`}</summary>
          <div className="facet-grid">
            {advancedFacets.map(facet => <Facet key={facet.name} label={facet.label} name={facet.name} value={draft[facet.name]} options={facet.options} onChange={change} disabled={!ready} />)}
          </div>
        </details>
        <div className="filter-actions">
          <button className="discovery-primary" type="submit" disabled={!ready}>Áp dụng bộ lọc</button>
          <button className="discovery-secondary" type="button" disabled={!ready} onClick={event => {
            closeAdvanced(event.currentTarget.form);
            apply(parseFilters(new URLSearchParams()));
          }}>Xóa bộ lọc</button>
        </div>
      </form>
      <section className="explore-results" aria-labelledby="explore-results-title" aria-busy={waiting}>
        <h2 id="explore-results-title" ref={resultsHeading} tabIndex={-1}>Workflow phù hợp</h2>
        {(applied.q || appliedLabels.length > 0) && <p className="applied-filters">
          {applied.q && <>Từ khóa: “{applied.q}”{appliedLabels.length > 0 && " · "}</>}
          {appliedLabels.join(" · ")}
        </p>}
        {waiting ? <output>Đang tải chỉ mục tìm kiếm…</output> : failed ? (
          <div>
            <p role="alert">Không tải được chỉ mục. Hãy thử lại hoặc xóa từ khóa để tiếp tục duyệt.</p>
            <button className="discovery-secondary" type="button" onClick={search.retry}>Thử lại</button>
          </div>
        ) : (
          <>
            <output className="result-count">{results.length} workflow</output>
            <DiscoveryList workflows={visible} empty="Không có workflow phù hợp với bộ lọc. Hãy điều chỉnh lựa chọn hoặc xóa bộ lọc."/>
            {ready && pagination.totalPages > 1 && (
              <nav aria-label="Trang kết quả" className="explore-pagination">
                <button type="button" className="discovery-secondary" disabled={pagination.page === 1}
                  onClick={() => changePage(pagination.page - 1)}>Trang trước</button>
                <output>Trang {pagination.page}/{pagination.totalPages}</output>
                <button type="button" className="discovery-secondary" disabled={pagination.page === pagination.totalPages}
                  onClick={() => changePage(pagination.page + 1)}>Trang sau</button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
