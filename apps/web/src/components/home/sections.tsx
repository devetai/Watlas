import type { Collection, DiscoveryWorkflow, Guide } from "@watlas/search";
import { Chain } from "@watlas/design-system/cartography/chain";
import { Cover } from "@watlas/design-system/cartography/cover";
import { Figure } from "@watlas/design-system/cartography/figure";
import { CollectionCover } from "@watlas/design-system/components/collection-cover";
import { CollectionEntry, CollectionGroup } from "@watlas/design-system/components/collection-entry";
import { DashList } from "@watlas/design-system/components/dash-list";
import { PathRow } from "@watlas/design-system/components/path-row";
import { TopicNav } from "@watlas/design-system/components/topic-nav";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import { Sign } from "@watlas/design-system/primitives/sign";
import { taxonomyFor } from "@watlas/search";
import { readDiscovery } from "../../catalog";
import { type Locale, formatNumber, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { CollectionFacts, WorkflowFacts, definitionOf, fieldOf, routeOf, topicsOf } from "./library";

// The parts of the home page that nobody has to wait for: plain HTML, no script.

export function Featured({ locale, workflows, total }: { locale: Locale; workflows: readonly DiscoveryWorkflow[]; total: number }) {
  const text = pageTexts[locale].home;
  const [lead, ...others] = workflows;
  if (!lead) return null;
  const entry = (workflow: DiscoveryWorkflow, size: "small" | "title") => (
    <WorkflowEntry
      title={workflow.title}
      href={localePath(locale, `workflows/${workflow.id}/`)}
      summary={size === "title" ? workflow.summary : undefined}
      size={size}
      field={workflow.domain}
      figure={<Figure graph={definitionOf(workflow.id)} field={workflow.domain} step={size === "title" ? 20 : undefined} />}
      facts={<WorkflowFacts locale={locale} workflow={workflow} />}
    />
  );
  return (
    <div className="sheet">
      <section className="wrap" aria-labelledby="home-featured">
        <div className="section-head"><h2 id="home-featured">{text.featured}</h2><a href={localePath(locale, "explore/")}>{text.all(total)}</a></div>
        <div className="grid">
          <div className="editorial-main home-lead">
            {entry(lead, "title")}
            <h4>{pageTexts[locale].workflow.outputs}</h4>
            <DashList items={lead.outputs} />
          </div>
          <ul className="editorial-aside home-more">{others.map(workflow => <li key={workflow.id}>{entry(workflow, "small")}</li>)}</ul>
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
  /** The heading says that these are paths; the name does not repeat it. */
  const short = (title: string) => {
    const rest = title.startsWith(text.pathPrefix) ? title.slice(text.pathPrefix.length) : title;
    return rest.charAt(0).toLocaleUpperCase(locale) + rest.slice(1);
  };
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
              title={short(path.title)}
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
        {collections.map((collection, place) => {
          const size = place === 0 ? "large" : place < 3 ? "medium" : "text";
          const large = size === "large";
          const field = fieldOf(collection);
          const routes = collection.workflowIds.map(routeOf);
          return (
            <CollectionEntry
              key={collection.id}
              title={collection.title}
              href={localePath(locale, `collections/${collection.id}/`)}
              summary={size === "medium" ? undefined : collection.summary}
              field={field}
              size={size}
              facts={<CollectionFacts locale={locale} collection={collection} />}
              cover={size !== "text" && (
                <CollectionCover field={field} fill={large} size={large ? "large" : "small"}>
                  {large
                    ? <Cover routes={routes} rows={routes.length > 6 ? 4 : 3} width={740} height={300} marks on="field" />
                    : <Cover routes={routes} rows={2} width={530} height={112} />}
                </CollectionCover>
              )}
            />
          );
        })}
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
