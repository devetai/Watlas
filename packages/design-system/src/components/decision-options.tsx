import { useId } from "react";
import { classNames } from "../primitives/class-names";
import { Icon } from "../primitives/icon";
import "./decision-options.css";

export type DecisionOption = {
  id: string;
  label: string;
  /** Name of the step it leads to. */
  leadsTo: string;
};
export type DecisionOptionsProps = {
  /** Heading of the group. */
  label: string;
  options: readonly DecisionOption[];
  chosen?: string;
  /** "Leads to:", before the name of the step. */
  leadsLabel: string;
  /** Word beside the tick. */
  chosenLabel: string;
  onChoose: (id: string) => void;
  /** Id of the element that says why nothing can be chosen now. While it is set a press does nothing. */
  lockedBy?: string;
  /** Language of the choices and of the steps, not of the words around them. */
  lang?: string;
};

/** The ways from a decision. One press decides, so these are buttons and no form. */
export function DecisionOptions({ label, options, leadsLabel, chosen, chosenLabel, onChoose, lockedBy, lang }: DecisionOptionsProps) {
  const id = useId();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form
    <div className="decision" role="group" aria-labelledby={id}>
      <h3 id={id}>{label}</h3>
      {options.map(option => {
        const on = option.id === chosen;
        const target = `${id}${option.id}`;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            aria-disabled={lockedBy ? true : undefined}
            aria-describedby={classNames(target, lockedBy)}
            onClick={() => {
              if (!lockedBy) onChoose(option.id);
            }}
          >
            <strong lang={lang}>{option.label}</strong>
            <small id={target}>{leadsLabel} <span lang={lang}>{option.leadsTo}</span></small>
            {on ? <span className="decision-chosen"><Icon name="check" />{chosenLabel}</span> : !lockedBy && <Icon name="next" />}
          </button>
        );
      })}
    </div>
  );
}
