import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { TAXONOMY } from "@watlas/search";
import { dataClient } from "../lib/data-client";
import { unfinishedIds } from "../lib/progress";
import { readRecent, sortByRecent } from "../lib/recent";
import { useDiscoverySearch } from "./useDiscoverySearch";

const pageSize = 10;
const kindLabels = { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" };

/** The way back for someone who left a workflow half done. */
function Resume() {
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
    if (waiting) dataClient.catalog().then(catalog => setTitles(new Map(catalog.workflows.map(({ id, title }) => [id, title]))), () => setFailed(true));
  }, [waiting]);
  // Progress for a workflow the library no longer has leads nowhere.
  const known = titles ? ids.filter(id => titles.has(id)) : ids;
  const [latest] = known;
  if (!latest) return null;
  // Without the catalog nobody knows whether that page still exists.
  if (failed) return <p className="resume"><a className="button" href="/vi/my-workflows/">Tiếp tục workflow đang làm</a></p>;
  return (
    <p className="resume">
      <a className="button" href={`/vi/workflows/${latest}/#workflow-workspace`}>Tiếp tục: {titles?.get(latest) ?? "workflow gần nhất"}</a>
      <a href="/vi/my-workflows/">{known.length} workflow đang làm</a>
    </p>
  );
}

export default function GlobalSearch() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const search = useDiscoverySearch(query);
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [all, setAll] = useState(false);
  const shown = all ? search.results : search.results.slice(0, pageSize);
  const count = `${search.results.length} kết quả cho “${query}”`;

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
    const focus = () => { if (location.hash === "#tim-kiem") input.current?.focus(); };
    const link = document.querySelector('.main-nav a[href="/#tim-kiem"]');
    const again = () => setTimeout(focus);
    focus();
    window.addEventListener("hashchange", focus);
    link?.addEventListener("click", again);
    return () => {
      window.removeEventListener("hashchange", focus);
      link?.removeEventListener("click", again);
    };
  }, [ready]);

  function show(next: string) {
    const path = next ? `/?${new URLSearchParams({ q: next })}` : "/";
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
      <search aria-label="Tìm kiếm thư viện"><form action="/vi/explore/" method="get" onSubmit={submit}>
        <label htmlFor="global-query">Tìm kiếm toàn bộ Watlas</label>
        <div className="search-row">
          <input ref={input} id="global-query" disabled={!ready} name="q" type="search" value={draft} maxLength={200} placeholder="Ví dụ: AI coding, viết blog…" onFocus={dataClient.prefetchSearch} onChange={event => {
            setDraft(event.target.value);
            if (event.target.value === "" && query) show("");
          }} />
          <button className="button primary" type="submit" disabled={!ready}>Tìm kiếm</button>
        </div>
      </form></search>
      {/* Present before any search: a live region added together with its text is often not read out. */}
      <output className="sr-only">{query && (search.status === "ready" ? count : search.status === "loading" ? "Đang tìm kiếm" : "")}</output>
      <Resume />
      {query && (
        <section className="search-results global-search-results" aria-labelledby="search-title" data-failed={search.status === "error" ? "" : undefined} aria-busy={search.status === "loading"}>
          <div className="section-heading">
            <h2 id="search-title" ref={heading} tabIndex={-1}>Kết quả tìm kiếm</h2>
            <button type="button" className="button quiet" onClick={clear}>Xóa tìm kiếm</button>
          </div>
          {search.status === "loading" && <p className="result-count">Đang tải chỉ mục tìm kiếm…</p>}
          {search.status === "error" && (
            <div>
              <p role="alert">Không tải được chỉ mục tìm kiếm. Bạn vẫn có thể duyệt thư viện bên dưới.</p>
              <button type="button" className="button" onClick={() => { search.retry(); heading.current?.focus(); }}>Thử lại</button>
              {/* After a new release only a fresh page knows the current script names. */}
              <button className="button quiet" type="button" onClick={() => location.reload()}>Tải lại trang</button>
            </div>
          )}
          {search.status === "ready" && (
            <>
              <p className="result-count">{count}{search.results.length > 0 && <> · <a href={`/vi/explore/?${new URLSearchParams({q: query})}`}>Lọc workflow theo từ khóa này</a></>}</p>
              {search.results.length > 0 ? (
                <ul className="document-list">
                  {shown.map(document => (
                    <li key={document.id}>
                      <a href={document.href}>
                        <div className="document-meta">{kindLabels[document.kind]}</div>
                        <strong>{document.title}</strong>
                        <p>{document.summary}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <div className="discovery-empty">
                <p>Không tìm thấy nội dung phù hợp. Thử từ khóa ngắn hơn, hoặc duyệt theo lĩnh vực:</p>
                {TAXONOMY.domains.map(({ id, label }) => <a key={id} className="button" href={`/vi/explore/${id}/`}>{label}</a>)}
              </div>}
              {shown.length < search.results.length && <button type="button" className="button" onClick={() => {
                setAll(true);
                history.replaceState({ all: true }, "");
                heading.current?.focus();
              }}>Xem cả {search.results.length} kết quả</button>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
