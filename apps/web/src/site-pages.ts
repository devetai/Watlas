import { publishedLocales, readDiscovery } from "./catalog";
import { type Locale, LOCALES, homePath, localeInfo, localePath, parsePath, translatedPath } from "./i18n/locale";
import { explorePaths } from "./lib/explore";
import { TAXONOMY } from "@watlas/search";

const cache = new Map<Locale, ReadonlySet<string>>();
/** Every page a published language has. Links to another language are only made from this list. */
export function localePages(locale: Locale): ReadonlySet<string> {
  let pages = cache.get(locale);
  if (!pages) {
    const { workflows, documents } = readDiscovery(locale);
    pages = new Set([homePath(locale), ...["collections/", "guides/", "about/", "my-workflows/"].map(path => localePath(locale, path)),
      ...explorePaths(workflows, TAXONOMY.domains, locale), ...documents.map(document => document.href)]);
    cache.set(locale, pages);
  }
  return pages;
}

export type LanguageLink = { locale: Locale; name: string; href: string; /** The same page, not only the same site. */ exact: boolean };
/** One link per other published language: to this page if it has one there, otherwise to its library. */
export function languageLinks(pathname: string): LanguageLink[] {
  const { locale: current } = parsePath(pathname);
  return LOCALES.filter(locale => locale !== current && publishedLocales().includes(locale)).map(locale => {
    const same = translatedPath(pathname, locale);
    const exact = same !== null && localePages(locale).has(same);
    return { locale, name: localeInfo[locale].name, href: exact ? same : localePath(locale, "explore/"), exact };
  });
}
