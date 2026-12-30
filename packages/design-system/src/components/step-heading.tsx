import type { ReactNode, Ref } from "react";
import "./step-heading.css";

export type StepHeadingProps = {
  title: string;
  /** Number and kind of the step: "Step 2 · Decision". */
  note?: ReactNode;
  lang?: string;
  /** The heading takes the focus when another step is shown. */
  ref?: Ref<HTMLHeadingElement>;
};

export function StepHeading({ title, note, lang, ref }: StepHeadingProps) {
  return (
    <header className="step-heading">
      <h2 ref={ref} tabIndex={-1} lang={lang}>{title}</h2>
      {note && <p>{note}</p>}
    </header>
  );
}
