import { type SubmitEvent, useEffect, useState } from "react";
import {
  type DiscoveryWorkflow, type Filters, TAXONOMY,
  parseFilters, serializeFilters, filterWorkflows
} from "@watlas/search";
import DiscoveryList from "./DiscoveryList";
import { useDiscoverySearch } from "./useDiscoverySearch";

function readLocation() {
  const params = new URLSearchParams(window.location.search);
  const pathDomain = /^\/vi\/explore\/([^/]+)\/?$/.exec(window.location.pathname)?.[1];
  if (pathDomain) params.set("domain", pathDomain);
  return parseFilters(params);
}

function destination(filters: Filters) {
  const params = serializeFilters(filters);
  const domain = filters.domain;
  if (domain) params.delete("domain");
  const query = params.toString();
  return `/vi/explore/${domain ? `${domain}/` : ""}${query ? `?${query}` : ""}`;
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
  workflows: readonly DiscoveryWorkflow[];
  initialDomain?: string;
}) {
  const initial = parseFilters(new URLSearchParams(initialDomain ? { domain: initialDomain } : {}));
  const [applied, setApplied] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [ready, setReady] = useState(false);
  const search = useDiscoverySearch(applied.q);

  useEffect(() => {
    function fromUrl() {
      const filters = readLocation();
      setApplied(filters);
      setDraft(filters);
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
    const path = destination(filters);
    // Domain changes navigate to the corresponding static route, keeping its
    // heading, canonical domain links and document title in sync with filters.
    if (new URL(path, window.location.origin).pathname !== window.location.pathname) {
      window.location.assign(path);
      return;
    }
    if (path !== window.location.pathname + window.location.search) window.history.pushState(null, "", path);
    setApplied(filters);
    setDraft(filters);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(draft);
  }

  const topics = TAXONOMY.topics.filter(topic => !draft.domain || topic.domain === draft.domain);
  const waiting = search.status === "loading";
  const failed = search.status === "error";
  const matched = applied.q ? search.results.filter(document => document.kind === "workflow").map(document => document.slug) : undefined;
  const results = filterWorkflows(workflows, applied, matched);

  return (
    <div className="explore">
      <form className="discovery-filters" data-pending={!ready ? "" : undefined} aria-label="Bộ lọc workflow" onSubmit={submit}>
        <label htmlFor="explore-query">Từ khóa</label>
        <input id="explore-query" name="q" type="search" disabled={!ready} value={draft.q} maxLength={200} onChange={event => change("q", event.target.value)} placeholder="Tìm workflow…" />
        <div className="facet-grid">
          <Facet label="Lĩnh vực" name="domain" value={draft.domain} options={TAXONOMY.domains} onChange={change} disabled={!ready} />
          <Facet label="Chủ đề" name="topic" value={draft.topic} options={topics} onChange={change} disabled={!ready} />
          <Facet label="Độ khó" name="difficulty" value={draft.difficulty} options={TAXONOMY.difficulties} onChange={change} disabled={!ready} />
          <Facet label="Mục đích" name="intent" value={draft.intent} options={TAXONOMY.intents} onChange={change} disabled={!ready} />
          <Facet label="Thời lượng" name="duration" value={draft.duration} options={TAXONOMY.durations} onChange={change} disabled={!ready} />
          <Facet label="Công cụ" name="tool" value={draft.tool} options={TAXONOMY.tools} onChange={change} disabled={!ready} />
        </div>
        <div className="filter-actions">
          <button className="discovery-primary" type="submit" disabled={!ready}>Áp dụng bộ lọc</button>
          <button className="discovery-secondary" type="button" disabled={!ready} onClick={() => apply(parseFilters(new URLSearchParams()))}>Xóa bộ lọc</button>
        </div>
      </form>
      <section className="explore-results" aria-labelledby="explore-results-title" aria-busy={waiting}>
        <h2 id="explore-results-title">Workflow phù hợp</h2>
        {waiting ? <output>Đang tải chỉ mục tìm kiếm…</output> : failed ? (
          <div>
            <p role="alert">Không tải được chỉ mục. Hãy thử lại hoặc xóa từ khóa để tiếp tục duyệt.</p>
            <button className="discovery-secondary" type="button" onClick={search.retry}>Thử lại</button>
          </div>
        ) : (
          <>
            <output className="result-count">{results.length} workflow</output>
            <DiscoveryList workflows={results} empty="Không có workflow phù hợp với bộ lọc. Hãy điều chỉnh lựa chọn hoặc xóa bộ lọc."/>
          </>
        )}
      </section>
    </div>
  );
}
