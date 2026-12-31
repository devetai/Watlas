import { Figure } from "@watlas/design-system/cartography/figure";
import { Related } from "@watlas/design-system/components/related";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import type { DiscoveryWorkflow } from "@watlas/search";
import { type Locale, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { WorkflowFacts, definitionOf } from "../home/library";

/** Runs in the build only, as home/library.tsx does. */
export default function RelatedWorkflows({ locale, workflows }: { locale: Locale; workflows: readonly DiscoveryWorkflow[] }) {
  return (
    <Related title={pageTexts[locale].workflow.related}>
      {workflows.map(workflow => (
        <WorkflowEntry
          key={workflow.id}
          title={workflow.title}
          href={localePath(locale, `workflows/${workflow.id}/`)}
          field={workflow.domain}
          figure={<Figure graph={definitionOf(workflow.id)} />}
          facts={<WorkflowFacts locale={locale} workflow={workflow} field={false} />}
        />
      ))}
    </Related>
  );
}
