import type { Collection, DiscoveryWorkflow, Guide } from "@watlas/search";
import { Chain } from "@watlas/design-system/cartography/chain";
import { Figure } from "@watlas/design-system/cartography/figure";
import { CollectionGroup } from "@watlas/design-system/components/collection-entry";
import { DashList } from "@watlas/design-system/components/dash-list";
import { PathRow } from "@watlas/design-system/components/path-row";
import { TopicNav } from "@watlas/design-system/components/topic-nav";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import { WorkflowLead } from "@watlas/design-system/components/workflow-lead";
import { Sign } from "@watlas/design-system/primitives/sign";
import { taxonomyFor } from "@watlas/search";
import { readDiscovery } from "../../catalog";
import { type Locale, formatNumber, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { CollectionLink } from "../collections/card";
import { pathName } from "../collections/links";
import { CollectionFacts, WorkflowFacts, definitionOf, routeOf, topicsOf } from "./library";

// The parts of the home page that nobody has to wait for: plain HTML, no script.

export function Featured({ locale, workflows, total }: { locale: Locale; workflows: readonly DiscoveryWorkflow[]; total: number }) {
  const text = pageTexts[locale].home;
  const [lead, ...others] = workflows;
  if (!lead) return null;
  const entry = (workflow: DiscoveryWorkflow, first = false) => {
    const look = {
      title: workflow.title, href: localePath(locale, `workflows/${workflow.id}/`), field: workflow.domain,
      figure: <Figure graph={definitionOf(workflow.id)} field={workflow.domain} step={first ? 20 : undefined} />,
      facts: <WorkflowFacts locale={locale} workflow={workflow} />,
    };
    return first ? <WorkflowLead {...look} summary={workflow.summary} size="title" /> : <WorkflowEntry {...look} />;
  };
  return (
    <div className="sheet">
      <section className="wrap" aria-labelledby="home-featured">
        <div className="section-head"><h2 id="home-featured">{text.featured}</h2><a href={localePath(locale, "explore/")}>{text.all(total)}</a></div>
        <div className="grid">
          <div className="editorial-main home-lead">
            {entry(lead, true)}
            <h4>{pageTexts[locale].workflow.outputs}</h4>
            <DashList items={lead.outputs} />
          </div>
          <ul className="editorial-aside home-more">{others.map(workflow => <li key={workflow.id}>{entry(workflow)}</li>)}</ul>
        </div>
      </section>
    </div>
  );
}

export function Fields({ locale }: { locale: Locale }) {
  const text = pageTexts[locale].home;
  const { workflows } = readDiscovery(locale);
  return (
    <section className="wrap editorial-section" aria-labelledby="home-topics">
      <h2 id="home-topics">{text.browse}</h2>
      <p className="muted">{text.topicNote}</p>
      {taxonomyFor(locale).domains.map(({ id, label }) => {
        const own = workflows.filter(({ domain }) => domain === id);
        const field = own[0]?.domain;
        if (!field) return null;
        const topics = topicsOf(locale, id);
        const href = localePath(locale, `explore/${id}/`);
        return (
          <div key={id} className="grid editorial-row" data-field={field}>
            <div className="editorial-name home-field">
              <h3><a href={href}><Sign field={field} />{label}</a></h3>
              <small>{pageTexts[locale].collections.size(own.length)}</small>
            </div>
            <div className="editorial-content">
              <TopicNav
                large
                unit={text.unit}
                topics={topics.map(topic => ({ href: `${href}?topic=${topic.id}`, name: topic.label, count: formatNumber(locale, topic.count) }))}
                all={{ href, label: text.topics(topics.length) }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function Paths({ locale, paths, choose }: { locale: Locale; paths: readonly Collection[]; choose: boolean }) {
  const text = pageTexts[locale].home;
  const { workflows } = readDiscovery(locale);
  const link = (id: string | undefined) => {
    const workflow = workflows.find(entry => entry.id === id);
    return workflow && <a href={localePath(locale, `workflows/${workflow.id}/`)}>{workflow.title}</a>;
  };
  return (
    <div className="sheet">
      <section className="wrap" aria-labelledby="home-paths">
        <div className="section-head">
          <h2 id="home-paths">{text.paths}</h2>
          {choose && <a href={localePath(locale, "guides/choose-learning-path/")}>{text.choosePath}</a>}
          <p className="home-note muted">{text.pathNote}</p>
        </div>
        <ul>
          {paths.map(path => (
            <PathRow
              key={path.id}
              title={pathName(locale, path)}
              href={localePath(locale, `collections/${path.id}/`)}
              facts={<CollectionFacts locale={locale} collection={path} />}
              chain={<Chain routes={path.workflowIds.map(routeOf)} step={9} />}
              note={<>{text.from} {link(path.workflowIds[0])} {text.until} {link(path.workflowIds.at(-1))}</>}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Collections({ locale, collections, total }: { locale: Locale; collections: readonly Collection[]; total: number }) {
  const text = pageTexts[locale].home;
  return (
    <section aria-labelledby="home-collections">
      <div className="section-head"><h2 id="home-collections">{text.collections}</h2><a href={localePath(locale, "collections/")}>{text.allCollections(total)}</a></div>
      <CollectionGroup>
        {collections.map((collection, place) => <CollectionLink key={collection.id} locale={locale} collection={collection} size={place === 0 ? "large" : place < 3 ? "medium" : "text"} />)}
      </CollectionGroup>
    </section>
  );
}

export function Guides({ locale, guides }: { locale: Locale; guides: readonly Guide[] }) {
  const text = pageTexts[locale].home;
  return (
    <section className="grid home-guides" aria-labelledby="home-guides">
      <div className="editorial-name"><h2 id="home-guides">{text.guides}</h2><p><a href={localePath(locale, "guides/")}>{text.allGuides}</a></p></div>
      <ul className="editorial-content">
        {guides.map(guide => <li key={guide.id}><WorkflowEntry title={guide.title} href={localePath(locale, `guides/${guide.id}/`)} summary={guide.summary} /></li>)}
      </ul>
    </section>
  );
}
