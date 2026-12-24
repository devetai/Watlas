import type { DiscoveryDocument } from "@watlas/search";
import { useEffect, useState } from "react";

type Searcher = (query: string) => DiscoveryDocument[];
let loadingIndex: Promise<Searcher> | undefined;

function fetchSearcher() {
  if (!loadingIndex) {
    loadingIndex = Promise.all([
      import("@watlas/search"),
      fetch("/vi/search-index.json")
    ]).then(async ([search, response]) => {
      if (!response.ok) throw new Error("Search index unavailable");
      const index = search.loadSearchIndex(await response.text());
      return (query: string) => search.searchDocuments(index, query);
    }).catch((error: unknown) => {
      loadingIndex = undefined;
      throw error;
    });
  }
  return loadingIndex;
}

type SearchState = {
  query: string;
  attempt: number;
  status: "loading" | "ready" | "error";
  results: DiscoveryDocument[];
};

export function useDiscoverySearch(query: string) {
  const normalized = query.trim();
  const [state, setState] = useState<SearchState>({
    query: "", attempt: 0, status: "ready", results: []
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!normalized) return;
    let active = true;
    setState({ query: normalized, attempt, status: "loading", results: [] });
    fetchSearcher().then(search => {
      if (active) setState({ query: normalized, attempt, status: "ready", results: search(normalized) });
    }).catch(() => {
      if (active) setState({ query: normalized, attempt, status: "error", results: [] });
    });
    return () => { active = false; };
  }, [normalized, attempt]);

  const effective: SearchState = !normalized
    ? { query: "", attempt: 0, status: "ready", results: [] }
    : state.query === normalized && state.attempt === attempt
      ? state
      : { query: normalized, attempt, status: "loading", results: [] };
  return { ...effective, retry: () => setAttempt(value => value + 1) };
}
