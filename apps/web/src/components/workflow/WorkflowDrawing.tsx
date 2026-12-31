import type { Workflow } from "@watlas/contracts";
import { stepRange } from "@watlas/design-system/cartography/route";
import { Strip } from "@watlas/design-system/cartography/strip";
import { WideRoute } from "@watlas/design-system/cartography/wide-route";
import { routeStates } from "@watlas/diagram/states";
import type { Session } from "@watlas/workflow-core";
import type { Locale } from "../../i18n/locale";
import { workflowTexts } from "../../i18n/workflow";

/** The real graph: across the page with its question and branches, below 80rem a strip with the question in words. */
export default function WorkflowDrawing({ locale, workflow, session }: { locale: Locale; workflow: Workflow; session: Session | null }) {
  const text = workflowTexts[locale];
  // Without a session nothing is walked and nobody stands anywhere: the drawing shows only the graph.
  const states = session ? routeStates(workflow, session) : {};
  const question = workflow.nodes.find(node => node.type === "decision");
  const ways = question?.options?.length ?? 1;
  return (
    <>
      <div className="detail-wide">
        <WideRoute
          graph={workflow}
          field={workflow.domain}
          states={states}
          label={`${text.steps(...stepRange(workflow))}, ${text.ways(ways)}`}
          names="choice"
          steps={Object.fromEntries(workflow.nodes.map(({ id, label }) => [id, label]))}
          branches={Object.fromEntries(workflow.edges.map(({ id, source, option }) => [id, workflow.nodes.find(node => node.id === source)?.options?.find(item => item.id === option)?.label ?? ""]))}
        />
      </div>
      <div className="detail-strip">
        <Strip graph={workflow} field={workflow.domain} states={states} />
        {question && <p>{text.asks(ways)} <em>{question.label}</em></p>}
      </div>
    </>
  );
}
