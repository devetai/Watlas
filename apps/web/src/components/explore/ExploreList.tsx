import type { ReactNode } from "react";
import { WorkflowRow, WorkflowTable, type WorkflowTableProps } from "@watlas/design-system/components/workflow-table";
import { type ExploreWorkflow, taxonomyFor } from "@watlas/search";
import { exploreTexts } from "../../i18n/explore";
import { type Locale, formatMinutes, localePath } from "../../i18n/locale";

type Props = Pick<WorkflowTableProps, "sorted" | "onSort"> & {
  locale: Locale;
  workflows: readonly Omit<ExploreWorkflow, "secondaryTopics" | "intents" | "tools">[];
  /** Save button of a workflow. The built page leaves its place empty. */
  save?: (workflow: { id: string; title: string }) => ReactNode;
};

/** The library as a table. The built page and the filtered one draw the same rows. */
export function ExploreList({ locale, workflows, save, ...table }: Props) {
  const { domains, topics, difficulties } = taxonomyFor(locale);
  const label = (list: readonly { id: string; label: string }[], id: string) => list.find(item => item.id === id)?.label ?? id;
  return (
    <WorkflowTable labelledBy="explore-results" heads={exploreTexts[locale].heads} {...table}>
      {workflows.map(workflow => (
        <WorkflowRow
          key={workflow.id}
          title={workflow.title}
          href={localePath(locale, `workflows/${workflow.id}/`)}
          summary={workflow.summary}
          field={{ id: workflow.domain, name: label(domains, workflow.domain) }}
          topic={label(topics, workflow.topic)}
          difficulty={label(difficulties, workflow.difficulty)}
          minutes={formatMinutes(locale, workflow.estimatedMinutes)}
          save={save?.(workflow)}
        />
      ))}
    </WorkflowTable>
  );
}
