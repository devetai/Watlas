import "./dash-list.css";

export type DashListProps = { items: readonly string[]; lang?: string };

/** Short points without an order: what a workflow needs and what it gives. */
export function DashList({ items, lang }: DashListProps) {
  // biome-ignore lint/suspicious/noArrayIndexKey: two points may have the same words, and the list has no state
  return <ul className="dash-list" lang={lang}>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}
