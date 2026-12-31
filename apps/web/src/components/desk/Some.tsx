import { Button } from "@watlas/design-system/primitives/button";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Locale } from "../../i18n/locale";
import { savedTexts } from "../../i18n/saved";

/** A list that grows on demand: a large personal library must not draw hundreds of routes at once. */
export function Some<T>({ locale, items, first, className, children }: { locale: Locale; items: readonly T[]; first: number; className?: string; children: (item: T) => ReactNode }) {
  const [limit, setLimit] = useState(first);
  const list = useRef<HTMLUListElement>(null);
  const from = useRef<number>(null);
  // The button moves down or goes away: the reader continues at the first new entry.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after the list has grown
  useEffect(() => {
    if (from.current === null) return;
    list.current?.children[from.current]?.querySelector("a")?.focus();
    from.current = null;
  }, [limit]);
  const left = items.length - limit;
  return (
    <>
      <ul className={className} ref={list}>{items.slice(0, limit).map(children)}</ul>
      {left > 0 && <Button look="plain" onClick={() => {
        from.current = limit;
        setLimit(limit + Math.max(first, 20));
      }}>{savedTexts[locale].more(Math.min(left, Math.max(first, 20)))}</Button>}
    </>
  );
}
