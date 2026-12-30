import type { ReactNode } from "react";
import type { FieldId } from "../primitives/sign";
import "./resume.css";

export type ResumeProps = {
  /** Name of the region. */
  label: string;
  field: FieldId;
  /** StepSign of the current step. */
  sign: ReactNode;
  /** "You are at the step “…”". */
  at: ReactNode;
  title: string;
  lang?: string;
  count: ReactNode;
  /** Link to the others that are under way. */
  others?: { href: string; label: string };
  /** The one ButtonLink that goes on. */
  action: ReactNode;
};

/** The workflow of the last visit, at the top of a page. */
export function Resume({ label, field, sign, at, title, lang, count, others, action }: ResumeProps) {
  return (
    <section className="resume" aria-label={label} data-field={field}>
      {sign}
      <div>
        <p className="muted">{at}</p>
        <p className="resume-title" lang={lang}>{title}</p>
      </div>
      <p className="resume-count">{count && <span>{count}</span>}{others && <a href={others.href}>{others.label}</a>}</p>
      {action}
    </section>
  );
}
