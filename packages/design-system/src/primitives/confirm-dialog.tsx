import { type ReactNode, useId } from "react";
import { Button } from "./button";
import { Dialog } from "./dialog";
import "./confirm-dialog.css";

export type ConfirmQuestionProps = {
  /** Names what would be lost. */
  title: string;
  children?: ReactNode;
  /** Names the act: "Delete progress", never "Yes". */
  action: string;
  /** The safe answer. */
  cancel: string;
  onConfirm: () => void;
  onClose: () => void;
  /** Id of the text, for the dialog around it. */
  textId?: string;
};

/** Content of the dialog, apart from it so that it can be shown in place. */
export function ConfirmQuestion({ title, children, action, cancel, onConfirm, onClose, textId }: ConfirmQuestionProps) {
  return (
    <>
      <h2>{title}</h2>
      {children && <div className="confirm-text" id={textId}>{children}</div>}
      <div className="confirm-actions">
        <Button onClick={onConfirm}>{action}</Button>
        <Button look="plain" data-first="" onClick={onClose}>{cancel}</Button>
      </div>
    </>
  );
}

export type ConfirmDialogProps = Omit<ConfirmQuestionProps, "textId"> & { open: boolean };

/** Asks before something is lost. The focus starts on the safe answer, and both answers close the dialog. */
export function ConfirmDialog({ open, title, children, action, cancel, onConfirm, onClose }: ConfirmDialogProps) {
  const text = useId();
  const confirm = () => {
    onConfirm();
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} label={title} role="alertdialog" className="confirm" aria-describedby={children ? text : undefined}>
      <ConfirmQuestion title={title} action={action} cancel={cancel} onConfirm={confirm} onClose={onClose} textId={text}>{children}</ConfirmQuestion>
    </Dialog>
  );
}
