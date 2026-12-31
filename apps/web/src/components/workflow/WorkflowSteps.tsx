import type { Workflow } from "@watlas/contracts";
import { layout } from "@watlas/design-system/cartography/layout";
import { branchInto, read } from "@watlas/design-system/cartography/route";
import { StepSign } from "@watlas/design-system/cartography/step-sign";
import { DashList } from "@watlas/design-system/components/dash-list";
import { VisuallyHidden } from "@watlas/design-system/primitives/visually-hidden";
import type { Locale } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { workflowTexts } from "../../i18n/workflow";
import { workspaceTexts } from "../../i18n/workspace";

/** Every step in the order of the map, with its branch, its options and what they lead to, and its checklist. Plain HTML, no script. */
export default function WorkflowSteps({ locale, workflow }: { locale: Locale; workflow: Workflow }) {
  const text = workflowTexts[locale];
  const nodes = new Map(workflow.nodes.map(node => [node.id, node]));
  const items = workflow.nodes.flatMap(node => node.checklist ?? []);
  // Said once when it is true of every item. Otherwise each required item says it.
  const every = items.every(item => item.required);
  return (
    <>
      {every && items.length > 0 && <VisuallyHidden>{text.required}</VisuallyHidden>}
      <ol className="detail-steps dash-quiet">
        {layout(workflow).rows.map(({ id, shared }) => {
          const node = nodes.get(id ?? "");
          // A branch without a step of its own is told by the option that leads past it.
          if (!node || node.type === "start" || node.type === "end") return null;
          const into = branchInto(workflow, read(workflow), node.id);
          const option = into && nodes.get(into.source)?.options?.find(item => item.id === into.option);
          const kind = [node.type !== "action" && workspaceTexts[locale].kinds[node.type], option && text.branch(option.label)].filter(Boolean).join(" · ");
          return (
            <li key={node.id} data-branch={shared ? undefined : ""}>
              <StepSign kind={node.type} />
              <h3>{node.label}</h3>
              {kind && <p>{kind}</p>}
              {node.options && (
                <ul className="detail-options">
                  {node.options.map(item => (
                    <li key={item.id}>{`${text.if} `}<em>{item.label}</em>{`: ${nodes.get(workflow.edges.find(edge => edge.source === node.id && edge.option === item.id)?.target ?? "")?.label}`}</li>
                  ))}
                </ul>
              )}
              {node.checklist && (
                <DashList quiet items={node.checklist.map(item => item.required && !every ? <>{item.label}<VisuallyHidden>{pageTexts[locale].workflow.required}</VisuallyHidden></> : item.label)} />
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
