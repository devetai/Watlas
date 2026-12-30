import type { SearchDocumentResult } from "@watlas/search";
import type { CatalogData } from "@watlas/search/catalog";
import { ErrorState } from "@watlas/design-system/components/error-state";
import { Facts } from "@watlas/design-system/components/facts";
import { SearchDialog, type SearchDialogGroup } from "@watlas/design-system/components/search-dialog";
import { Button } from "@watlas/design-system/primitives/button";
import { Key } from "@watlas/design-system/primitives/key";
import { Loading } from "@watlas/design-system/primitives/loading";
import type { FieldId } from "@watlas/design-system/primitives/sign";
import { useEffect, useRef, useState } from "react";
import { type Locale, formatMinutes, formatNumber, localePath } from "../../i18n/locale";
import { searchTexts } from "../../i18n/search";
import { panelTexts } from "../../i18n/site";
import { dataClient } from "../../lib/data-client";
import { useDiscoverySearch } from "../useDiscoverySearch";
import { type Unfinished, readUnfinished } from "./unfinished";

export type PanelField = { id: FieldId; href: string; label: string; /** "26 workflow". */ count: string };
export type SearchPanelProps = {
  locale: Locale;
  fields: readonly PanelField[];
  open: boolean;
  words: string;
  onClose: () => void;
  onType: (words: string) => void;
  onFollow: (href: string) => void;
};

const FIRST = 10;
/** A collection or a guide that matches is not hidden behind many workflows. */
const OTHERS = 3;
const UNFINISHED = 3;

/** Search over the page: today's search with its own look. It comes with the first opening, and the index with it. */
export default function SearchPanel({ locale, fields, open, words, onClose, onType, onFollow }: SearchPanelProps) {
  const text = searchTexts[locale];
  const input = useRef<HTMLInputElement>(null);
  const panel = panelTexts[locale];
  const query = open ? words.trim() : "";
  const { status, results, retry } = useDiscoverySearch(query, locale);
  const [workflows, setWorkflows] = useState<ReadonlyMap<string, CatalogData["workflows"][number]>>(new Map());
  const [unfinished, setUnfinished] = useState<readonly Unfinished[]>([]);
  /** The words for which all results are shown. */
  const [all, setAll] = useState("");
  // What was found last stays while the next words are looked up, so the list does not blink at every key.
  const [last, setLast] = useState<readonly SearchDocumentResult[]>([]);

  useEffect(() => {
    if (!open) return;
    let there = true;
    dataClient(locale).prefetchSearch();
    void readUnfinished(locale).then(list => there && setUnfinished(list.slice(0, UNFINISHED)));
    return () => {
      there = false;
    };
  }, [open, locale]);
  useEffect(() => {
    if (status === "loading") return;
    setLast(results);
    // The facts are extra: without them a result still has its title.
    if (results.length) dataClient(locale).catalog().then(data => setWorkflows(new Map(data.workflows.map(workflow => [workflow.id, workflow]))), () => {});
  }, [status, results, locale]);

  const row = (found: SearchDocumentResult): SearchDialogGroup["results"][number] => {
    const workflow = found.kind === "workflow" ? workflows.get(found.slug) : undefined;
    const field = fields.find(({ id }) => id === workflow?.domain);
    return {
      id: found.id,
      href: found.href,
      title: found.title,
      more: workflow && field ? <Facts field={{ id: field.id, name: field.label }}>{formatMinutes(locale, workflow.estimatedMinutes)}</Facts> : found.summary,
    };
  };
  const group = (list: readonly SearchDocumentResult[]): SearchDialogGroup[] => {
    const others = list.filter(({ kind }) => kind !== "workflow").slice(0, OTHERS);
    const shown = new Set(all === query ? list : [...list.filter(({ kind }) => kind === "workflow").slice(0, FIRST - others.length), ...others]);
    return [...new Set(list.map(({ kind }) => kind))].map(kind => ({
      name: panel.kinds[kind],
      total: formatNumber(locale, list.filter(found => found.kind === kind).length),
      results: list.filter(found => found.kind === kind && shown.has(found)).map(row),
    }));
  };

  const loading = status === "loading";
  const none = query !== "" && status === "ready" && !results.length;
  const list = loading ? last : results;
  const found = query && list.length ? group(list) : [];
  const browse: SearchDialogGroup = { name: panel.fields, results: fields.map(({ id, href, label, count }) => ({ id, href, title: label, field: id, more: count })) };
  const begun: SearchDialogGroup[] = !query && unfinished.length ? [{ name: panel.unfinished, results: unfinished }] : [];
  const count = query && results.length ? text.count(results.length, query) : "";

  /** For a button that goes away with its press. */
  const thenWrite = (act: () => void) => () => {
    act();
    input.current?.focus();
  };
  let message = null;
  if (loading && !last.length) message = <Loading lines={5}>{text.loading}</Loading>;
  else if (none) message = <><p><strong>{panel.none(query)}</strong></p><p>{panel.tip}</p></>;
  else if (status === "error") {
    message = (
      // After a new release only a fresh page knows the current script names.
      <ErrorState title={panel.failedTitle} retry={{ label: text.retry, onPress: thenWrite(retry) }} others={<Button look="text" onClick={() => location.reload()}>{text.reload}</Button>}>
        {panel.failed}
      </ErrorState>
    );
  }
  return (
    <SearchDialog
      open={open}
      input={input}
      onClose={onClose}
      value={words}
      onChange={onType}
      onFollow={onFollow}
      groups={found.length || loading ? found : [...begun, browse]}
      stale={loading}
      labels={{
        region: text.region, field: text.label, placeholder: panel.placeholder, hint: panel.hint, clear: panel.clear, close: panel.close, results: text.results,
      }}
      status={loading ? text.searching : none ? panel.none(query) : count}
      message={message}
      more={!loading && found.reduce((sum, { results: rows }) => sum + rows.length, 0) < results.length
        && <Button look="plain" onClick={thenWrite(() => setAll(query))}>{text.showAll(results.length)}</Button>}
      foot={count && <><span aria-hidden="true">{count}</span><a href={`${localePath(locale, "explore/")}?${new URLSearchParams({ q: query })}`}>{text.filter}</a></>}
      keys={<><span><Key>↑</Key> <Key>↓</Key> {panel.move}</span><span><Key>Enter</Key> {panel.open}</span></>}
    />
  );
}
