// Order in which workflows were last worked on, newest first. Only a convenience
// for sorting and resuming: progress itself never depends on it, so damaged or
// unavailable data simply means "no order known".
export const recentKey = "watlas:recent:v1";
const limit = 100;

export const cleanRecent = (ids: unknown): string[] => Array.isArray(ids)
  ? [...new Set(ids.filter((id): id is string => typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id)))].slice(0, limit)
  : [];

export function readRecent(store: Pick<Storage, "getItem">): string[] {
  try {
    const raw = store.getItem(recentKey);
    if (!raw || raw.length > 10_000) return [];
    const data = JSON.parse(raw) as { storageVersion?: unknown; workflowIds?: unknown } | null;
    return data?.storageVersion === 1 ? cleanRecent(data.workflowIds) : [];
  } catch { return []; }
}

export function touchRecent(id: string, store: Pick<Storage, "getItem" | "setItem">) {
  try {
    const previous = readRecent(store);
    if (previous[0] === id) return;
    const workflowIds = [id, ...previous.filter(other => other !== id)].slice(0, limit);
    store.setItem(recentKey, JSON.stringify({ storageVersion: 1, workflowIds }));
  } catch { /* Ordering is optional. */ }
}

/** Newest first; workflows never touched since this was introduced keep their order after them. */
export function sortByRecent<T>(items: readonly T[], idOf: (item: T) => string, recent: readonly string[]): T[] {
  const rank = new Map(recent.map((id, index) => [id, index]));
  return [...items].sort((a, b) => (rank.get(idOf(a)) ?? recent.length) - (rank.get(idOf(b)) ?? recent.length));
}
