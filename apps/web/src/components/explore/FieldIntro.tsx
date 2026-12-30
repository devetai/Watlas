import { Cover } from "@watlas/design-system/cartography/cover";
import { Figure } from "@watlas/design-system/cartography/figure";
import { CollectionCover } from "@watlas/design-system/components/collection-cover";
import { Facts } from "@watlas/design-system/components/facts";
import { TopicNav } from "@watlas/design-system/components/topic-nav";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import type { FieldId } from "@watlas/design-system/primitives/sign";
import { isLearningPath, readDiscovery } from "../../catalog-discovery";
import { readHome } from "../../content/home";
import { type Locale, formatMinutes, formatNumber, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { CollectionFacts, difficultyName, fieldOf, routeOf, stepsOf, topicsOf } from "../home/library";

/** What a field is about, in facts of the library: size, topics, where to begin. Runs in the build only. */
export function FieldIntro({ locale, field }: { locale: Locale; field: FieldId }) {
  const text = pageTexts[locale].explore;
  const { workflows, collections } = readDiscovery(locale);
  const own = workflows.filter(({ domain }) => domain === field);
  if (!own.length) return null;
  const minutes = own.map(({ estimatedMinutes }) => estimatedMinutes);
  const topics = topicsOf(locale, field);
  const [largest] = topics;
  const first = readHome(locale).featured.filter(({ domain }) => domain === field).slice(0, 3);
  const every = collections.filter(collection => fieldOf(collection) === field);
  const sets = every.toSorted((a, b) => Number(isLearningPath(b)) - Number(isLearningPath(a)) || b.workflowIds.length - a.workflowIds.length).slice(0, 3);
  return (
    <div className="wrap explore-intro" data-field={field}>
      <div className="grid explore-meet">
        <CollectionCover field={field} fill size="band"><Cover routes={own.map(({ id }) => routeOf(id))} rows={2} width={760} height={160} marks on="field" /></CollectionCover>
        <div className="explore-say">
          <p className="lead">
            {text.intro(own.length, formatMinutes(locale, Math.min(...minutes)), formatMinutes(locale, Math.max(...minutes)))}
            {largest && largest.count > 1 && ` ${text.largest(largest.label, largest.count)}`}
          </p>
          <a href="#explore-results">{text.jump(own.length)}</a>
        </div>
      </div>
      <nav className="grid explore-part" aria-labelledby="explore-topics">
        <div className="explore-name-of"><h2 id="explore-topics">{text.topics}</h2><p className="muted">{text.topicNote}</p></div>
        <div className="explore-topics">
          <TopicNav unit={pageTexts[locale].home.unit} topics={topics.map(({ id, label, count }) => ({ href: `${localePath(locale, `explore/${field}/`)}?topic=${id}#explore-results`, name: label, count: formatNumber(locale, count) }))} />
        </div>
      </nav>
      {(first.length > 0 || sets.length > 0) && (
        <div className="grid explore-part">
          {first.length > 0 && (
            <section className="explore-first" aria-labelledby="explore-first">
              <h2 id="explore-first">{text.first}</h2>
              {first.map(({ id, title, summary, estimatedMinutes, difficulty }) => (
                <WorkflowEntry
                  key={id}
                  title={title}
                  href={localePath(locale, `workflows/${id}/`)}
                  summary={summary}
                  field={field}
                  figure={<Figure graph={routeOf(id).graph} field={field} />}
                  facts={<Facts>{pageTexts[locale].home.steps(...stepsOf(id))}{formatMinutes(locale, estimatedMinutes)}{difficultyName(locale, difficulty)}</Facts>}
                />
              ))}
            </section>
          )}
          {sets.length > 0 && (
            <section className="explore-sets" aria-labelledby="explore-sets">
              <div className="section-head">
                <h2 id="explore-sets">{text.sets}</h2>
                {every.length > sets.length && <a href={localePath(locale, "collections/")}>{pageTexts[locale].home.allCollections(collections.length)}</a>}
              </div>
              {sets.map(collection => <WorkflowEntry key={collection.id} title={collection.title} href={localePath(locale, `collections/${collection.id}/`)} facts={<CollectionFacts locale={locale} collection={collection} />} />)}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
