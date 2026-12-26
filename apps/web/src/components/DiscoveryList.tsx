import { type ExploreWorkflow, TAXONOMY } from "@watlas/search";

export default function DiscoveryList({ workflows, empty }: {
  workflows: readonly Pick<ExploreWorkflow, "id" | "title" | "summary" | "domain" | "estimatedMinutes" | "difficulty">[];
  empty?: string;
}) {
  return workflows.length ? (
    <ul className="catalog">
      {workflows.map(workflow => (
        <li key={workflow.id}>
          <a href={`/vi/workflows/${workflow.id}/`} className="entry">
            <p className="metadata">
              <strong data-domain={workflow.domain}>
                {TAXONOMY.domains.find(domain => domain.id === workflow.domain)?.label ?? workflow.domain}
              </strong>
              <span>{workflow.estimatedMinutes} phút</span>
              <span>{TAXONOMY.difficulties.find(difficulty => difficulty.id === workflow.difficulty)?.label}</span>
            </p>
            <div>
              <h3>{workflow.title}</h3>
              <p>{workflow.summary}</p>
            </div>
            <span className="arrow" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  ) : <p className="discovery-empty">{empty ?? "Chưa có workflow phù hợp."}</p>;
}
