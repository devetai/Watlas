import { IconButton } from "./icon-button";
import "./dialog-head.css";

export type DialogHeadProps = {
  /** The name of the dialog, once more for the eye. */
  title: string;
  closeLabel: string;
  onClose: () => void;
};

/** First child of a Dialog that has a title and a close button. It stays in view while the content scrolls. */
export function DialogHead({ title, closeLabel, onClose }: DialogHeadProps) {
  return (
    <header className="dialog-head">
      <h2>{title}</h2>
      <IconButton icon="close" label={closeLabel} onClick={onClose} />
    </header>
  );
}
