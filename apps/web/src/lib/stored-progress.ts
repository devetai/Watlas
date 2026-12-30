import type { Session } from "@watlas/workflow-core";

// What can be said about stored progress without the engine. Whoever needs more reads it through progress.ts.
export const progressKey = (id: string) => `watlas:session:v1:${id}`;

/** The stored text itself, to notice that another tab changed it. */
export const readRawProgress = (id: string, store: Pick<Storage, "getItem">) => store.getItem(progressKey(id));

/** Workflows with stored progress, whether or not the library still has them. */
export function storedProgressIds(store: Pick<Storage, "key" | "length">): string[] {
  const prefix = progressKey("");
  return Array.from({ length: store.length }, (_, index) => store.key(index) ?? "")
    .filter(name => name.startsWith(prefix) && name.length > prefix.length).map(name => name.slice(prefix.length));
}

/** What the stored progress says about itself. Only for pointing to it: the
 * workflow page itself decides whether the progress is usable. */
export function claimedStatus(id: string, store: Pick<Storage, "getItem">): Session["status"] | null {
  try {
    const status = JSON.parse(readRawProgress(id, store) ?? "null")?.status;
    return status === "in-progress" || status === "completed" ? status : null;
  } catch { return null; }
}

/** Workflows that say they are under way. */
export const unfinishedIds = (store: Pick<Storage, "key" | "length" | "getItem">): string[] =>
  storedProgressIds(store).filter(id => claimedStatus(id, store) === "in-progress");
