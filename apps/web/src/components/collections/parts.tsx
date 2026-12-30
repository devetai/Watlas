import type { Collection, DiscoveryWorkflow } from "@watlas/search";
import { Chain } from "@watlas/design-system/cartography/chain";
import { Cover } from "@watlas/design-system/cartography/cover";
import { Figure } from "@watlas/design-system/cartography/figure";
import { CollectionCover } from "@watlas/design-system/components/collection-cover";
import { type CollectionEntryProps, CollectionGroup } from "@watlas/design-system/components/collection-entry";
import { CollectionForm, type CollectionFormProps } from "@watlas/design-system/components/collection-forms";
import { PathEntry } from "@watlas/design-system/components/path-entry";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import { ButtonLink } from "@watlas/design-system/primitives/button";
import { VisuallyHidden } from "@watlas/design-system/primitives/visually-hidden";
import { readDiscovery } from "../../catalog-discovery";
import { editorialTexts } from "../../i18n/editorial";
import { type Locale, localePath } from "../../i18n/locale";
import { CollectionFacts, WorkflowFacts, definitionOf, fieldOf, routeOf, totalTime } from "../home/library";
import { CollectionLink } from "./card";
import { pathName } from "./links";

// Parts of the pages of collections. Plain HTML, no script.

/** Collections of one goal, the largest first. */
export function CollectionSet({ locale, collections, form, level }: { locale: Locale; collections: readonly Collection[]; form?: Exclude<CollectionFormProps["form"], "row"> } & Pick<CollectionEntryProps, "level">) {
  const items = collections.map((collection, place) => (
    <CollectionLink key={collection.id} locale={locale} collection={collection} level={level} size={place === 0 ? "large" : place < 3 && form !== "column" ? "medium" : "text"} />
  ));
  return form ? <CollectionForm form={form}>{items}</CollectionForm> : <CollectionGroup>{items}</CollectionGroup>;
}

export function RelatedCollections({ locale, collections }: { locale: Locale; collections: readonly Collection[] }) {
  // One cover alone would look lost.
  const size = collections.length > 1 ? "medium" : "text";
  return <CollectionForm form="row">{collections.map(collection => <CollectionLink key={collection.id} locale={locale} collection={collection} size={size} />)}</CollectionForm>;
}

/** The picture at the head of a collection without an order. Its shape is the same at every width, so nothing is cut above or below. */
export function CollectionPicture({ collection }: { collection: Collection }) {
  const routes = collection.workflowIds.map(routeOf);
  return (
    <CollectionCover field={fieldOf(collection)} fill>
      <Cover routes={routes} rows={routes.length > 6 ? 4 : 3} width={530} height={290} marks on="field" />
    </CollectionCover>
  );
}

/** A learning path in the list of all collections. */
export function PathLink({ locale, path }: { locale: Locale; path: Collection }) {
  const { workflows } = readDiscovery(locale);
  return (
    <PathEntry
      title={pathName(locale, path)}
      href={localePath(locale, `collections/${path.id}/`)}
      summary={path.summary}
      facts={<CollectionFacts locale={locale} collection={path} />}
      chain={<Chain routes={path.workflowIds.map(routeOf)} step={9} />}
      workflows={path.workflowIds.flatMap(id => workflows.filter(workflow => workflow.id === id)).map(({ id, title }) => ({ href: localePath(locale, `workflows/${id}/`), title }))}
    />
  );
}

/** The one thing to do on the page of a path. */
export function StartLink({ locale, workflow }: { locale: Locale; workflow: DiscoveryWorkflow }) {
  return (
    <>
      <ButtonLink href={localePath(locale, `workflows/${workflow.id}/`)} iconEnd="next">
        {editorialTexts[locale].collection.start}<VisuallyHidden>: {workflow.title}</VisuallyHidden>
      </ButtonLink>
      <span aria-hidden="true">{workflow.title}</span>
    </>
  );
}

/** A workflow in the list of a collection. CollectionTools puts the save button into its last part. */
export function CollectionWorkflow({ locale, workflow, field }: { locale: Locale; workflow: DiscoveryWorkflow; /** Says the field: only where it is not that of the collection. */ field: boolean }) {
  return (
    <WorkflowEntry
      title={workflow.title}
      href={localePath(locale, `workflows/${workflow.id}/`)}
      summary={workflow.summary}
      field={workflow.domain}
      figure={<Figure graph={definitionOf(workflow.id)} field={workflow.domain} />}
      facts={<WorkflowFacts locale={locale} workflow={workflow} field={field} />}
      save={<span data-save={workflow.id} />}
    />
  );
}

export function TotalTime({ locale, collection }: { locale: Locale; collection: Collection }) {
  return <dl><dt>{editorialTexts[locale].collection.total}</dt><dd>{totalTime(locale, collection)}</dd></dl>;
}
