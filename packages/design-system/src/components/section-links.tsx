import { type FieldId, Sign } from "../primitives/sign";
import "./section-links.css";

export type SectionLinksProps = {
  /** Workflows have the sign of their field, collections have none. */
  links: readonly { href: string; title: string; field?: FieldId; lang?: string }[];
};

/** What an answer or a chapter of a guide recommends at its end. */
export function SectionLinks({ links }: SectionLinksProps) {
  if (!links.length) return null;
  return (
    <ul className="section-links">
      {links.map(link => <li key={link.href}>{link.field && <Sign field={link.field} />}<a href={link.href} lang={link.lang}>{link.title}</a></li>)}
    </ul>
  );
}
