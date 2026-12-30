import { type FieldId, Sign } from "../primitives/sign";
import "./field-nav.css";

export type FieldNavProps = {
  /** Name of the navigation. */
  label: string;
  /** Without `field` the entry stands for all of them. */
  items: readonly { href: string; name: string; count: string; field?: FieldId; current?: boolean }[];
};

/** The three fields with the number of workflows in each. */
export function FieldNav({ label, items }: FieldNavProps) {
  return (
    <nav className="field-nav" aria-label={label}>
      <ul>
        {items.map(item => (
          <li key={item.href} data-field={item.field}>
            <a href={item.href} aria-current={item.current ? "page" : undefined}>
              {item.field && <Sign field={item.field} />}
              <span className="field-name">{item.name}</span>
              <small>{item.count}</small>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
