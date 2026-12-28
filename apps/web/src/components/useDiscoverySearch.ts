import type { SearchDocumentResult } from "@watlas/search";
import { useEffect, useState } from "react";
import type { Locale } from "../i18n/locale";
import { dataClient } from "../lib/data-client";

type SearchState = {
  query: string;
  attempt: number;
  status: "loading" | "ready" | "error";
  results: SearchDocumentResult[];
};

export function useDiscoverySearch(query: string, locale: Locale) {
  const normalized = query.trim();
  const [state, setState] = useState<SearchState>({
    query: "", attempt: 0, status: "ready", results: []
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!normalized) return;
    let active = true;
    setState({ query: normalized, attempt, status: "loading", results: [] });
    dataClient(locale).search(normalized).then(results => {
      if (active) setState({ query: normalized, attempt, status: "ready", results });
    }).catch(() => {
      if (active) setState({ query: normalized, attempt, status: "error", results: [] });
    });
    return () => { active = false; };
  }, [normalized, attempt, locale]);

  const effective: SearchState = !normalized
    ? { query: "", attempt: 0, status: "ready", results: [] }
    : state.query === normalized && state.attempt === attempt
      ? state
      : { query: normalized, attempt, status: "loading", results: [] };
  return { ...effective, retry: () => setAttempt(value => value + 1) };
}
