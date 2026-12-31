import { StepHeading } from "@watlas/design-system/components/step-heading";
import { StepTurn } from "@watlas/design-system/components/step-turn";
import { Button } from "@watlas/design-system/primitives/button";
import { Notice } from "@watlas/design-system/primitives/notice";
import { Prose } from "@watlas/design-system/primitives/prose";
import { nodeOf, selectedPath, type Session, type Workflow } from "@watlas/workflow-core";
import type { ComponentProps, Ref } from "react";
import type { Locale } from "../../i18n/locale";
import { workspaceTexts } from "../../i18n/workspace";
import { Content } from "../Content";
import { wayThrough } from "./way";

type Props = {
  locale: Locale;
  workflow: Workflow;
  session: Session | null;
  /** The step on screen. */
  view: string;
  preview: boolean;
  blocks: ComponentProps<typeof Content>["blocks"];
  outputs: readonly string[];
  heading: Ref<HTMLHeadingElement>;
  /** null: back to the current step. */
  onShow: (id: string | null) => void;
};

/** What is read: the step, or the beginning and the end of the workflow. Nothing here changes progress. */
export function Step({ locale, workflow, session, view, preview, blocks, outputs, heading, onShow }: Props) {
  const text = workspaceTexts[locale];
  const node = nodeOf(workflow, view);
  const finished = session?.status === "completed";
  const done = !!session?.completedNodeIds.includes(view);
  const kind = text.kinds[node.type];
  const way = wayThrough(workflow, session?.decisions ?? {}, view);
  const at = way.indexOf(view);
  // On a way that the reader did not choose, a number would count steps that are not done.
  const beside = !selectedPath(workflow, session?.decisions ?? {}).includes(view) && !!session && !way.includes(session.activeNodeId);

  const turn = (id: string | undefined) => {
    if (id === undefined) return;
    const { type, label } = nodeOf(workflow, id);
    if (type === "start" ? session : type === "end" && !finished) return;
    return { title: label, onSelect: () => onShow(id) };
  };
  const before = turn(way[at - 1]);
  const after = turn(way[at + 1]);
  const open = node.type === "decision" && !session?.decisions[view];
  const list = (items: readonly string[]) => <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>;
  const choices = workflow.nodes.flatMap(item => {
    const option = item.options?.find(({ id }) => id === session?.decisions[item.id]);
    return option ? [`${item.label} → ${option.label}`] : [];
  });

  return (
    <div className="workspace-step">
      {preview && (
        <div className="workspace-preview">
          <Notice compact actions={(
            <Button look="text" icon="back" onClick={() => onShow(null)}>{finished ? text.backToResult : session ? text.backToStep : text.backToStart}</Button>
          )}>
            <p id="workspace-preview"><strong>{done ? text.review : text.preview}.</strong> {done ? (node.type === "decision" ? text.canChange : text.completedStep) : text.previewOnly}</p>
          </Notice>
        </div>
      )}
      <StepHeading
        ref={heading}
        title={node.type === "end" ? (finished && !preview ? text.finished : text.end) : node.type === "start" ? text.start : node.label}
        note={kind && (beside ? text.other(kind) : text.step(at, kind))}
      />
      {node.type === "start" && <Prose><p>{workflow.summary}</p><p>{text.intro}</p></Prose>}
      {node.type === "end" && (
        <Prose>
          {finished && !preview && <p>{text.finishedNote(session.completedNodeIds.length)}</p>}
          {outputs.length > 0 && <><h3>{finished && !preview ? text.outputs : text.results}</h3>{list(outputs)}</>}
          {finished && choices.length > 0 && <><h3>{text.choices}</h3>{list(choices)}</>}
        </Prose>
      )}
      {kind && <Content key={view} locale={locale} blocks={blocks} />}
      {(before || after || open) && (
        <StepTurn
          label={text.steps}
          previous={before && { ...before, label: text.previous }}
          next={after && { ...after, label: session && preview ? text.next : text.readAhead }}
          wait={open ? text.wait : undefined}
        />
      )}
    </div>
  );
}
