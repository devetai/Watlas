import type { ReactNode } from "react";
import "./dash-list.css";

export type DashListProps = {
  items: readonly ReactNode[];
  lang?: string;
  /**
   * Smaller and muted: details under a point, such as the checklist of a step. An element around all these lists has the class `dash-quiet`,
   * so that a page with many of them says it once.
   */
  quiet?: boolean;
};

/** Short points without an order: what a workflow needs and what it gives. */
export function DashList({ items, lang, quiet }: DashListProps) {
  // biome-ignore lint/suspicious/noArrayIndexKey: two points may have the same words, and the list has no state
  return <ul className={quiet ? undefined : "dash-list"} lang={lang}>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}
