import type { SearchDocumentResult } from "@watlas/search";
// Not the package root: that would add the taxonomy to every page with a search field.
import { catalogDocuments, parseCatalog, type CatalogData } from "@watlas/search/catalog";
import type { PartitionedSearch } from "@watlas/search/partition";
import type { ExecutionWorkflow, StepNames } from "@watlas/workflow-core";
import type { Locale } from "../i18n/locale";

// Browser access to the static data files. One instance per page: concurrent
// callers share a request, successful data stays in memory, failures are never
// cached (so a retry really re-fetches) and nothing is written to storage.
// An execution file holds the graph and the names of its steps in every language, so all languages read the same file.
const graphs = "/vi/data/execution";
const timeoutMs = 15_000;

/** A script that never answers would otherwise leave the search loading for ever. */
function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Script unavailable")), timeoutMs); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export function createDataClient(fetchImpl: typeof fetch = (...args) => fetch(...args), locale: Locale = "vi") {
  const base = `/${locale}/data`;
  const cache = new Map<string, Promise<unknown>>();
  const names = new Map<string, StepNames>();

  function load<T>(name: string, parse: (raw: unknown) => T | Promise<T>, url = `${base}/${name}.json`): Promise<T> {
    const existing = cache.get(name);
    if (existing) return existing as Promise<T>;
    const pending = (async () => {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`Static data unavailable: ${name}`);
      return parse(await response.json());
    })();
    cache.set(name, pending);
    pending.catch(() => {
      // A stale failure must not evict a newer request for the same file.
      if (cache.get(name) === pending) cache.delete(name);
    });
    return pending;
  }

  const catalog = (): Promise<CatalogData> => load("catalog", parseCatalog);
  let searcher: Promise<PartitionedSearch> | undefined;

  function openSearch(): Promise<PartitionedSearch> {
    if (searcher) return searcher;
    const pending = (async () => {
      const [{ PartitionedSearch }, data, core] = await Promise.all([
        inTime(import("@watlas/search/partition")), catalog(), load("search/core", raw => raw),
      ]);
      return new PartitionedSearch(core, catalogDocuments(data, locale), data.revision, locale);
    })();
    searcher = pending;
    pending.catch(() => { if (searcher === pending) resetSearch(); });
    return pending;
  }

  function resetSearch() {
    searcher = undefined;
    for (const name of cache.keys()) if (name === "catalog" || name.startsWith("search/")) cache.delete(name);
  }

  async function attempt(query: string): Promise<SearchDocumentResult[]> {
    const opened = openSearch();
    const search = await opened;
    try {
      // All shards or no result: Promise.all rejects before search() is reached.
      await Promise.all(search.missingShards(query).map(async shard =>
        search.addShard(shard, await load(`search/terms-${shard}`, raw => raw))));
      return search.search(query);
    } catch (error) {
      // Also covers a shard that vanished with a newer deployment: a retry must
      // start from a fresh core, not ask for the same missing file again.
      if (searcher === opened) resetSearch();
      throw error;
    }
  }

  return {
    catalog,
    // Imported on use: only My Workflows, which already loads this module, needs it.
    execution: (id: string): Promise<ExecutionWorkflow> => load(`execution/${id}`, async raw => {
      const { parseExecution, stepNames, unpackExecution } = await inTime(import("@watlas/workflow-core"));
      const graph = parseExecution(unpackExecution(raw), id);
      names.set(id, stepNames(raw));
      return graph;
    }, `${graphs}/${id}.json`),
    /** Names of the steps in the order of the nodes. Undefined until `execution` has loaded, and when this language has none. */
    stepNames: (id: string, language: Locale = locale) => names.get(id)?.[language],
    /** Asks the site itself, past every cache. Throws unless the answer is certain. */
    async isRemoved(id: string): Promise<boolean> {
      const response = await fetchImpl(`${graphs}/${encodeURIComponent(id)}.json`, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
      if (response.status === 404) return true;
      if (!response.ok) throw new Error(`Static data unavailable: ${id}`);
      return false;
    },
    async search(query: string): Promise<SearchDocumentResult[]> {
      try {
        return await attempt(query);
      } catch (error) {
        // A deployment happened while this page was open. Everything was
        // dropped above; one fresh attempt gets a consistent set.
        if ((error as Error).name !== "SearchRevisionError") throw error;
        return attempt(query);
      }
    },
    /** Warm the first search on intent (focus). Errors surface on real use. */
    prefetchSearch() { void openSearch().catch(() => {}); },
  };
}

const clients = new Map<Locale, ReturnType<typeof createDataClient>>();
/** The one client of a page for its language. */
export function dataClient(locale: Locale) {
  const client = clients.get(locale) ?? createDataClient(undefined, locale);
  clients.set(locale, client);
  return client;
}
