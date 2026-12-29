/** Address in the hash, so that the mockup runs from a file: #/vi/explore?domain=ai. Same shape as the real addresses. */
import { type AnchorHTMLAttributes, type MouseEvent, useEffect, useSyncExternalStore } from "react";
import type { Locale } from "./data";
export type Place = { locale: Locale; path: string; parts: string[]; query: URLSearchParams };
const read = (): string => location.hash.slice(1) || "/vi/";
export const parse = (raw: string): Place => {
  const [path = "", query = ""] = raw.split("?"), [, first, ...rest] = path.split("/");
  return { locale: first === "en" ? "en" : "vi", path: rest.join("/").replace(/\/$/, ""), parts: rest.filter(Boolean), query: new URLSearchParams(query) };
};
const listen = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
let last = "", place = parse(read());
export const here = () => { const raw = read(); if (raw !== last) { last = raw; place = parse(raw); } return place; };
export const usePlace = () => useSyncExternalStore(listen, here);
/** Names of the demo reader. Every link made while it is on carries it, so that its progress can be followed through the site. */
export const CARRIED = ["reader", "filled"];
export const to = (l: Locale, path = "", query?: Record<string, string> | URLSearchParams) => { const p = new URLSearchParams(query); if (!p.has("demo") && CARRIED.includes(here().query.get("demo") ?? "")) p.set("demo", "reader"); const q = p.toString(); return `#/${l}/${path}${q ? `?${q}` : ""}`; };
export const go = (href: string, replace = false) => { if (replace) { history.replaceState(history.state, "", href); dispatchEvent(new HashChangeEvent("hashchange")); } else location.hash = href; };
/** A new entry that closes something when the reader goes Back: `opened` marks it, so that closing by hand can take it away again. */
export const goOpened = (href: string) => { go(href); history.replaceState({ opened: true }, ""); };
export const isOpened = () => !!(history.state as { opened?: boolean } | null)?.opened;
/** The same page in the other language, with its filters. */
export const inOther = (p: Place, l: Locale) => to(l, p.path, p.query);
/** New page: top of the page and focus on its title, as a page load would do. Query changes keep the place. */
export const usePageStart = (key: string) => useEffect(() => { scrollTo(0, 0); }, [key]);
export function Jump({ target, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { target: string }) {
  const click = (e: MouseEvent) => { e.preventDefault(); const el = document.getElementById(target); el?.scrollIntoView(); el?.focus({ preventScroll: true }); };
  return <a href={`#${target}`} onClick={click} {...rest} />;
}
