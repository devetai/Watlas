import { Checkbox } from "../primitives/checkbox";
import { Checklist, type ChecklistProps } from "./checklist";

export type CheckpointProps = Omit<ChecklistProps, "children"> & {
  /** The last tick: the reader has compared the result. */
  confirm: { label: string; note?: string; checked: boolean; missing?: boolean; onChange: (checked: boolean) => void };
};

/** A checklist that ends with a confirmation by the reader. */
export function Checkpoint({ confirm, ...list }: CheckpointProps) {
  return (
    <Checklist {...list}>
      <Checkbox
        label={confirm.label}
        note={confirm.note}
        checked={confirm.checked}
        missing={confirm.missing}
        onChange={event => confirm.onChange(event.target.checked)}
      />
    </Checklist>
  );
}
