import type { DiscoveryWorkflow } from "@watlas/search";
import { HeroRoute } from "@watlas/design-system/cartography/hero-route";
import { ButtonLink } from "@watlas/design-system/primitives/button";
import { SegmentedPanels } from "@watlas/design-system/primitives/segmented-panels";
import { Sign } from "@watlas/design-system/primitives/sign";
import { readCatalog } from "../../catalog";
import { type Locale, formatMinutes, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { difficultyName, domainName, stepsOf } from "./library";

function Sample({ locale, workflow }: { locale: Locale; workflow: DiscoveryWorkflow }) {
  const text = pageTexts[locale].home;
  const definition = readCatalog(locale).find(({ id }) => id === workflow.id);
  if (!definition) throw new Error(`Unknown workflow: ${workflow.id}`);
  const options = definition.nodes.flatMap(node => node.options ?? []);
  const nameOf = (id: string) => options.find(option => option.id === id)?.label ?? "";
  const facts = [
    [text.facts.duration, formatMinutes(locale, workflow.estimatedMinutes)],
    [text.facts.length, text.steps(...stepsOf(workflow.id))],
    [text.facts.difficulty, difficultyName(locale, workflow.difficulty)],
    [text.facts.ways, text.ways(options.length)],
  ];
  return (
    <HeroRoute
      graph={definition}
      field={workflow.domain}
      titleId={`sample-${workflow.domain}`}
      title={workflow.title}
      label={pageTexts[locale].workflow.steps}
      steps={Object.fromEntries(definition.nodes.map(({ id, label }) => [id, label]))}
      options={Object.fromEntries(definition.edges.flatMap(({ id, option }) => option ? [[id, nameOf(option)]] : []))}
      facts={<>
        <dl className="home-facts">{facts.map(([name, value]) => <div key={name}><dt className="muted">{name}</dt><dd>{value}</dd></div>)}</dl>
        <ButtonLink href={localePath(locale, `workflows/${workflow.id}/`)} iconEnd="next">{text.open}</ButtonLink>
      </>}
      marks={text.marks}
    />
  );
}

/** One real workflow of each field, large. All of them are in the page; the choice needs no script. */
export function Samples({ locale, workflows }: { locale: Locale; workflows: readonly DiscoveryWorkflow[] }) {
  return (
    <SegmentedPanels
      label={pageTexts[locale].home.sample}
      name="sample"
      options={workflows.map(workflow => ({
        value: workflow.domain,
        field: workflow.domain,
        label: <><Sign field={workflow.domain} />{domainName(locale, workflow.domain)}</>,
        panel: <Sample locale={locale} workflow={workflow} />,
      }))}
    />
  );
}
