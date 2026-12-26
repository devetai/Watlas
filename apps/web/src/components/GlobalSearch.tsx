import { useEffect, useState, type SubmitEvent } from "react";
import { dataClient } from "../lib/data-client";
import { useDiscoverySearch } from "./useDiscoverySearch";

const kindLabels = { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" };

export default function GlobalSearch() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const search = useDiscoverySearch(query);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(draft.trim());
  }

  return (
    <div className="global-search">
      {ready && <search aria-label="Tìm kiếm thư viện"><form action="/vi/explore/" method="get" onSubmit={submit}>
        <label htmlFor="global-query">Tìm kiếm toàn bộ Watlas</label>
        <div className="search-row">
          <input id="global-query" name="q" type="search" value={draft} maxLength={200} placeholder="Ví dụ: AI coding, viết blog…" onFocus={dataClient.prefetchSearch} onChange={event => {
            setDraft(event.target.value);
            if (event.target.value === "") setQuery("");
          }} />
          <button className="discovery-primary" type="submit">Tìm kiếm</button>
        </div>
      </form></search>}
      {query && (
        <section className="search-results global-search-results" aria-labelledby="search-title" aria-busy={search.status === "loading"}>
          <h2 id="search-title">Kết quả tìm kiếm</h2>
          {search.status === "loading" && <output>Đang tải chỉ mục tìm kiếm…</output>}
          {search.status === "error" && (
            <div>
              <p role="alert">Không tải được chỉ mục tìm kiếm. Bạn vẫn có thể duyệt thư viện bên dưới.</p>
              <button type="button" className="discovery-secondary" onClick={search.retry}>Thử lại</button>
            </div>
          )}
          {search.status === "ready" && (
            <>
              <output>{search.results.length} kết quả cho “{query}”</output>
              {search.results.length > 0 ? (
                <ul className="document-list">
                  {search.results.map(document => (
                    <li key={document.id}>
                      <a href={document.href}>
                        <div className="document-meta">{kindLabels[document.kind]}</div>
                        <strong>{document.title}</strong>
                        <p>{document.summary}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <p className="discovery-empty">Không tìm thấy nội dung phù hợp. Thử từ khóa khác hoặc duyệt theo lĩnh vực.</p>}
              <a href={`/vi/explore/?${new URLSearchParams({q: query})}`}>Lọc workflow theo từ khóa này</a>
            </>
          )}
        </section>
      )}
    </div>
  );
}
