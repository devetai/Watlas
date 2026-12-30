import { Icon } from "../primitives/icon";
import "./step-turn.css";

type Turn = {
  /** "Previous step", or "Read ahead" where the step cannot be done yet. */
  label: string;
  title: string;
  lang?: string;
  onSelect: () => void;
};
export type StepTurnProps = {
  /** Name of the navigation. */
  label: string;
  previous?: Turn;
  next?: Turn;
  /** Instead of the next step while a choice decides it. */
  wait?: string;
};

/** Reading the step before and after. It never changes progress. */
export function StepTurn({ label, previous, next, wait }: StepTurnProps) {
  return (
    <nav className="step-turn" aria-label={label}>
      {previous
        ? <button type="button" onClick={previous.onSelect}><Icon name="back" /><span>{previous.label}</span><b lang={previous.lang}>{previous.title}</b></button>
        : <span />}
      {next
        ? <button type="button" className="on" onClick={next.onSelect}><Icon name="next" /><span>{next.label}</span><b lang={next.lang}>{next.title}</b></button>
        : wait && <p>{wait}</p>}
    </nav>
  );
}
