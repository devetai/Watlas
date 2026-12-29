/** Saved data of the mockup: the real rules of the site (progress, bookmarks, recent) over keys of its own, so that nothing of the site is read or changed. */
import { useSyncExternalStore } from "react";
import { type Session, type Workflow, start } from "@watlas/workflow-core";
import { readBookmarks, setBookmark } from "../../../../apps/web/src/lib/bookmarks";
import { readProgress, removeProgress, saveProgress } from "../../../../apps/web/src/lib/progress";
import { readRecent, touchRecent } from "../../../../apps/web/src/lib/recent";
import { definition, type Locale } from "./data";
import { here } from "./router";
import { demoShelf } from "./samples";
const PREFIX = "mockup:";
const memory = new Map<string, string>();
const raw = (() => { try { localStorage.setItem(PREFIX, "1"); localStorage.removeItem(PREFIX); return localStorage; } catch { return null; } })();
const kept = () => raw ? Object.keys(raw).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length)) : [...memory.keys()];
/** Data of the reader in a demo state go to its shelf in memory; preferences such as the theme always to the storage. */
const demo = (k = "watlas:session") => /^watlas:(session|bookmarks|recent)/.test(k) ? demoShelf(here()) : undefined;
export const box = {
  getItem: (k: string) => { const d = demo(k); return d ? d.getItem(k) : raw ? raw.getItem(PREFIX + k) : memory.get(k) ?? null; },
  setItem: (k: string, v: string) => { const d = demo(k); if (d) d.setItem(k, v); else if (raw) raw.setItem(PREFIX + k, v); else memory.set(k, v); },
  removeItem: (k: string) => { const d = demo(k); if (d) d.removeItem(k); else if (raw) raw.removeItem(PREFIX + k); else memory.delete(k); },
  key: (i: number) => { const d = demo(); return d ? d.key(i) : kept()[i] ?? null; }, get length() { return demo()?.length ?? kept().length; },
};
const keys = () => Array.from({ length: box.length }, (_, i) => box.key(i) ?? "");
let version = 0; const watchers = new Set<() => void>();
export const changed = () => { version++; for (const f of watchers) f(); };
addEventListener("storage", changed);
/** Call in a component that reads saved data. */
export const useStore = () => useSyncExternalStore(f => { watchers.add(f); return () => watchers.delete(f); }, () => version);

export const progress = (w: Workflow, l: Locale) => readProgress(w, box, l);
export const save = (w: Workflow, s: Session) => { const error = saveProgress(w, s, box); changed(); return error; };
export const forget = (id: string) => { removeProgress(id, box); changed(); };
export const begin = (w: Workflow) => { const s = start(w); save(w, s); return s; };
export const bookmarks = (l: Locale) => readBookmarks(box, l);
export const bookmark = (id: string, on: boolean, l: Locale) => { const r = setBookmark(box, id, on, l); changed(); return r; };
export const recent = () => readRecent(box);
export const visited = (id: string) => { touchRecent(id, box); };
export const clearAll = () => { for (const k of keys()) box.removeItem(k); changed(); };
export const workflowsWithProgress = (l: Locale) => keys().filter(k => k.startsWith("watlas:session:v1:")).flatMap(k => { const w = definition(l, k.slice("watlas:session:v1:".length)); return w ? [{ w, read: progress(w, l) }] : []; });
