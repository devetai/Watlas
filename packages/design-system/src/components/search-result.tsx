import type { MouseEvent, ReactNode } from "react";
import { Icon } from "../primitives/icon";
import { type FieldId, Sign } from "../primitives/sign";
import "./search-result.css";

export type SearchResultProps = {
  /** Id for aria-activedescendant of the field. */
  id: string;
  href: string;
  title: string;
  lang?: string;
  /** For a result that is a field itself. */
  field?: FieldId;
  /** Facts or a sentence. */
  more?: ReactNode;
  selected: boolean;
  onPoint: () => void;
  onFollow: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/** A link with the role of an option: arrows choose it from the field, and opening it in a new tab still works. */
export function SearchResult({ id, href, title, lang, field, more, selected, onPoint, onFollow }: SearchResultProps) {
  return (
    <a id={id} href={href} role="option" tabIndex={-1} aria-selected={selected} data-field={field} onPointerMove={onPoint} onClick={onFollow}>
      <span className="search-name" lang={lang}>{field && <Sign field={field} />}{title}</span>
      {more && <span className="search-more">{more}</span>}
      <Icon name="enter" />
    </a>
  );
}

export type SearchGroupProps = { name: string; total?: string; children: ReactNode };

export function SearchGroup({ name, total, children }: SearchGroupProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form
    <div className="search-group" role="group" aria-label={name}>
      <p aria-hidden="true"><span>{name}</span>{total !== undefined && <span>{total}</span>}</p>
      {children}
    </div>
  );
}
