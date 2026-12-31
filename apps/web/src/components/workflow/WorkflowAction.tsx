import { Button, ButtonLink } from "@watlas/design-system/primitives/button";
import { Notice } from "@watlas/design-system/primitives/notice";
import type { Locale } from "../../i18n/locale";
import { storageTexts } from "../../i18n/storage";
import { workflowTexts } from "../../i18n/workflow";
import { workspaceTexts } from "../../i18n/workspace";

type Props = {
  locale: Locale;
  /** reset: what is saved cannot be used. Nothing is replaced here; the workspace asks first. */
  state: "new" | "active" | "completed" | "reset";
  /** Title of the step where the reader is. */
  at?: string | undefined;
  /** Progress in words: "2/5 steps". */
  count?: string | undefined;
  /** Missing in the static page: the button is then a link to the workspace. */
  onStart?: (() => void) | undefined;
};

const WORKSPACE = "#workflow-workspace";

/** The one thing to do on the first view, and what stands beside it. */
export default function WorkflowAction({ locale, state, at, count, onStart }: Props) {
  const text = workflowTexts[locale];
  const workspace = workspaceTexts[locale];
  if (state === "new") {
    return (
      <div className="detail-act">
        {onStart
          ? <Button size="large" iconEnd="next" onClick={onStart}>{workspace.start}</Button>
          : <ButtonLink size="large" href={WORKSPACE} iconEnd="next">{workspace.start}</ButtonLink>}
        <ButtonLink size="large" href={WORKSPACE} look="plain">{workspace.readAhead}</ButtonLink>
      </div>
    );
  }
  if (state === "reset") {
    return (
      <div className="detail-act">
        <Notice kind="warning" onGround>{storageTexts[locale].damaged}</Notice>
        <ButtonLink size="large" href={WORKSPACE}>{text.check}</ButtonLink>
      </div>
    );
  }
  const done = state === "completed";
  return (
    <div className="detail-act">
      <ButtonLink size="large" href={WORKSPACE} iconEnd="next">{done ? workspace.jumpDone : workspace.jumpResume}</ButtonLink>
      <p>{done ? text.done : `${[at && text.at(at), count].filter(Boolean).join(". ")}.`}</p>
    </div>
  );
}
