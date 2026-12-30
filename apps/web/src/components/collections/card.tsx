import type { Collection } from "@watlas/search";
import { Chain } from "@watlas/design-system/cartography/chain";
import { Cover } from "@watlas/design-system/cartography/cover";
import { CollectionCover } from "@watlas/design-system/components/collection-cover";
import { CollectionEntry, type CollectionEntryProps } from "@watlas/design-system/components/collection-entry";
import { isLearningPath } from "../../catalog-discovery";
import { type Locale, localePath } from "../../i18n/locale";
import { CollectionFacts, fieldOf, routeOf } from "../home/library";

// What the home page shares with the pages of collections. It stands alone, so that Home does not get the styles of paths and other groups.

/** A collection in a list. The cover is drawn from its workflows; without one it is a line of text. */
export function CollectionLink({ locale, collection, size, level }: { locale: Locale; collection: Collection; size: "large" | "medium" | "text" } & Pick<CollectionEntryProps, "level">) {
  const large = size === "large";
  const field = fieldOf(collection);
  const routes = collection.workflowIds.map(routeOf);
  const cover = isLearningPath(collection)
    ? <Chain routes={routes} />
    : (
      <CollectionCover field={field} fill={large} size={large ? "large" : "small"}>
        {large
          ? <Cover routes={routes} rows={routes.length > 6 ? 4 : 3} width={740} height={300} marks on="field" />
          : <Cover routes={routes} rows={2} width={530} height={112} />}
      </CollectionCover>
    );
  return (
    <CollectionEntry
      title={collection.title}
      href={localePath(locale, `collections/${collection.id}/`)}
      summary={size === "medium" ? undefined : collection.summary}
      field={field}
      size={size}
      level={level}
      facts={<CollectionFacts locale={locale} collection={collection} />}
      cover={size !== "text" && cover}
    />
  );
}
