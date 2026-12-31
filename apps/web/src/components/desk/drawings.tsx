import { Strip } from "@watlas/design-system/cartography/strip";
import { WideRoute } from "@watlas/design-system/cartography/wide-route";
import type { WorkflowProgress } from "../../lib/bookmarks";
import { drawn } from "../../lib/drawn";

/** The route of a workflow with progress. A module of its own: only a reader with progress loads it. */
export const RouteStrip = ({ item }: { item: WorkflowProgress }) => <Strip {...drawn(item)} field={item.workflow.domain} />;

/** Across the page, and as a strip where that has no room. */
export function LeadRoute({ item, here, label }: { item: WorkflowProgress; here: string; label: string }) {
  const drawing = drawn(item);
  return (
    <>
      <div className="desk-wide"><WideRoute {...drawing} field={item.workflow.domain} names="here" here={here} label={label} /></div>
      <div className="desk-strip"><Strip {...drawing} field={item.workflow.domain} /></div>
    </>
  );
}
