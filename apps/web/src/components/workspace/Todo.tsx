import { Checklist } from "@watlas/design-system/components/checklist";
import { Checkpoint } from "@watlas/design-system/components/checkpoint";
import { DecisionOptions } from "@watlas/design-system/components/decision-options";
import { StepAction } from "@watlas/design-system/components/step-action";
import { type Action, canComplete, itemKey, nodeOf, outgoing, type Session, type Workflow } from "@watlas/workflow-core";
import { useState } from "react";
import type { Locale } from "../../i18n/locale";
import { workspaceTexts } from "../../i18n/workspace";

/** Required items of a step that are not checked off. */
export function missingOf(workflow: Workflow, session: Session | null, id: string) {
  return nodeOf(workflow, id).checklist?.filter(item => item.required && session?.checklist[itemKey(id, item.id)] !== true).length ?? 0;
}

type Props = {
  locale: Locale;
  workflow: Workflow;
  session: Session | null;
  view: string;
  preview: boolean;
  /** What is stored cannot be used and has to be reset first. */
  damaged: boolean;
  onAct: (action: Action) => void;
  onBegin: () => void;
};

/** What the reader does at a step: check off, choose, confirm, finish. Whether something may be done is asked of the engine. */
export function Todo({ locale, workflow, session, view, preview, damaged, onAct, onBegin }: Props) {
  const text = workspaceTexts[locale];
  // After a press on the locked button the missing items are marked. Give this part a key of the step and the session.
  const [asked, setAsked] = useState(false);
  const node = nodeOf(workflow, view);
  const mine = !!session && !preview;
  const missing = missingOf(workflow, session, view);
  const ready = !!session && canComplete(workflow, session, view);
  const gate = node.type !== "checkpoint" ? text.gate(missing)
    : node.checklist?.some(item => item.required) ? text.gateCheckpoint(missing) : text.gateConfirm;
  const note = (required: boolean, open: boolean) => required ? (asked && open ? text.missing : text.required) : undefined;

  const list = {
    legend: node.checklist?.length ? text.checklist : text.kinds.checkpoint ?? "",
    disabled: !mine,
    items: (node.checklist ?? []).map(({ id, label, required }) => {
      const checked = session?.checklist[itemKey(view, id)] === true;
      return { id, label, checked, note: note(required, !checked), missing: asked && required && !checked };
    }),
    onToggle: (itemId: string, checked: boolean) => onAct({ type: "toggle", nodeId: view, itemId, checked }),
  };
  const confirmed = session?.checkpoints[view] === true;

  return (
    <>
      {!session && <StepAction label={damaged ? text.resetProgress : text.start} note={damaged ? undefined : text.startHint} onPress={onBegin} />}
      {node.options && (
        <DecisionOptions
          label={text.branch}
          options={node.options.map(({ id, label }) => ({
            id, label, leadsTo: nodeOf(workflow, outgoing(workflow, view).find(edge => edge.option === id)?.target ?? view).label,
          }))}
          chosen={session?.decisions[view]}
          leadsLabel={text.leadsTo("").trim()}
          chosenLabel={text.chosen}
          lockedBy={session && (!preview || session.completedNodeIds.includes(view)) ? undefined : "workspace-preview"}
          onChoose={optionId => onAct({ type: "choose", nodeId: view, optionId })}
        />
      )}
      {node.type === "checkpoint" ? (
        <Checkpoint {...list} confirm={{
          label: text.confirmResult, note: note(true, !confirmed), checked: confirmed, missing: asked && !confirmed,
          onChange: checked => onAct({ type: "confirm", nodeId: view, checked }),
        }} />
      ) : list.items.length > 0 && <Checklist {...list} />}
      {mine && (node.type === "action" || node.type === "checkpoint") && (
        <StepAction
          label={text.complete}
          missing={ready ? undefined : asked ? `${gate} ${text.marked}` : gate}
          ready={text.ready}
          onPress={() => ready ? onAct({ type: "complete", nodeId: view }) : setAsked(true)}
        />
      )}
    </>
  );
}
