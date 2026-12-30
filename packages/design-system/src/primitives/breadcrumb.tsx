import "./breadcrumb.css";

export type BreadcrumbProps = {
  /** Name of the navigation. */
  label: string;
  /** The pages above this one, from the top. The page itself is its heading and not repeated here. */
  items: readonly { href: string; label: string }[];
};

export function Breadcrumb({ label, items }: BreadcrumbProps) {
  return (
    <nav className="crumbs" aria-label={label}>
      <ol>{items.map(item => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}</ol>
    </nav>
  );
}
