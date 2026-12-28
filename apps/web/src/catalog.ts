import type { DiscoveryData } from "@watlas/search";
import type { loadSnapshot } from "@watlas/content-pipeline";
import { type Locale, SOURCE_LOCALE } from "./i18n/locale";
import catalog from "../../../generated/catalog.json";

// The trusted CLI validates and generates this artifact before Astro starts.
export type CatalogEntry = ReturnType<typeof loadSnapshot>[number];

type Library = { workflows: { definition: unknown; content: Record<string, CatalogEntry["content"][string] | undefined> }[]; discovery: unknown };
const translations = (catalog as { translations?: Partial<Record<Locale, Library>> }).translations ?? {};

/** The languages with reviewed content, Vietnamese first. Only these have pages. */
export const publishedLocales = (): Locale[] => [SOURCE_LOCALE, ...Object.keys(translations) as Locale[]];

function library(locale: Locale): Library {
  const source = locale === SOURCE_LOCALE ? catalog as unknown as Library : translations[locale];
  if (!source) throw new Error(`No reviewed content in ${locale}`);
  return source;
}

export function readEntries(locale: Locale = SOURCE_LOCALE): CatalogEntry[] {
  // JSON inference adds absent keys from sibling workflows as undefined.
  // Rebuild the content lookup with only the entry's own normalized blocks.
  return library(locale).workflows.map(({ definition, content }) => ({
    definition: definition as CatalogEntry["definition"],
    content: Object.fromEntries(Object.entries(content).flatMap(([file, blocks]) => blocks ? [[file, blocks]] : [])),
  }));
}

export function readCatalog(locale: Locale = SOURCE_LOCALE) {
  return readEntries(locale).map(entry => entry.definition);
}

export function readDiscovery(locale: Locale = SOURCE_LOCALE): DiscoveryData {
  return library(locale).discovery as DiscoveryData;
}
