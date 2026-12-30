import { isLearningPath, readDiscovery } from "../catalog-discovery";
import { type Locale, SOURCE_LOCALE } from "../i18n/locale";
import home from "./home.json";

// Chosen by hand for the home page. Titles and texts always come from the library.
export type HomeChoice = {
  /** The first one leads. */
  featured: readonly string[];
  /** Thematic collections: one large, two of medium size, the rest as text. */
  collections: readonly string[];
  /** For each field the workflows that may stand as the large route: the first one that a language has is shown. */
  samples: Readonly<Record<string, readonly string[]>>;
};
type Entry = { id: string };

/** A chosen ID that no longer exists must stop the build, not leave a gap. */
function known(ids: readonly string[], library: readonly Entry[]) {
  const missing = ids.find(id => !library.some(entry => entry.id === id));
  if (missing) throw new Error(`Unknown entry in content/home.json: ${missing}`);
  return ids;
}

/** What a language does not have yet gives its place to the next entry it has. */
export function curated<T extends Entry>(ids: readonly string[], items: readonly T[], library: readonly Entry[]): T[] {
  const chosen = known(ids, library).flatMap(id => items.filter(entry => entry.id === id));
  return [...chosen, ...items.filter(entry => !ids.includes(entry.id))].slice(0, ids.length);
}

export function readHome(locale: Locale, choice: HomeChoice = home) {
  const { workflows, collections } = readDiscovery(locale);
  const source = readDiscovery(SOURCE_LOCALE);
  return {
    featured: curated(choice.featured, workflows, source.workflows),
    collections: curated(choice.collections, collections.filter(collection => !isLearningPath(collection)), source.collections),
    samples: Object.entries(choice.samples).flatMap(([field, ids]) => {
      const wrong = known(ids, source.workflows).find(id => source.workflows.some(entry => entry.id === id && entry.domain !== field));
      if (wrong) throw new Error(`Sample of another field in content/home.json: ${wrong}`);
      return ids.flatMap(id => workflows.filter(entry => entry.id === id)).slice(0, 1);
    }),
  };
}
