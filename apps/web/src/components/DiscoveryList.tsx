import type { ReactNode } from "react";
import { type ExploreWorkflow, taxonomyFor } from "@watlas/search";
import { exploreTexts } from "../i18n/explore";
import { type Locale, formatMinutes, localePath } from "../i18n/locale";

export default function DiscoveryList({ locale, workflows, empty, ordered = false }: {
  locale: Locale;
  workflows: readonly Pick<ExploreWorkflow, "id" | "title" | "summary" | "domain" | "estimatedMinutes" | "difficulty">[];
  empty?: ReactNode;
  /** The order is part of the meaning, as in a learning path. */
  ordered?: boolean;
}) {
  const taxonomy = taxonomyFor(locale);
  const List = ordered ? "ol" : "ul";
  return workflows.length ? (
    <List className={ordered ? "catalog numbered" : "catalog"}>
      {workflows.map(workflow => (
        <li key={workflow.id}>
          <a href={localePath(locale, `workflows/${workflow.id}/`)} className="entry">
            <p className="metadata">
              <strong data-domain={workflow.domain}>
                {taxonomy.domains.find(domain => domain.id === workflow.domain)?.label ?? workflow.domain}
              </strong>
              <span>{formatMinutes(locale, workflow.estimatedMinutes)}</span>
              <span>{taxonomy.difficulties.find(difficulty => difficulty.id === workflow.difficulty)?.label}</span>
            </p>
            <div>
              <h3>{workflow.title}</h3>
              <p>{workflow.summary}</p>
            </div>
          </a>
        </li>
      ))}
    </List>
  ) : <div className="discovery-empty">{empty ?? exploreTexts[locale].empty}</div>;
}
