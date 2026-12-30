import type { Collection, EditorialSection } from "@watlas/search";
import { SectionLinks } from "@watlas/design-system/components/section-links";
import { readDiscovery } from "../../catalog-discovery";
import { type Locale, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";

// What the pages of guides share with those of collections. It stands alone, so that a guide does not get the styles of covers and lists.

/** Where a heading says that these are paths, the name does not repeat it. */
export function pathName(locale: Locale, { title }: Collection) {
  const prefix = pageTexts[locale].home.pathPrefix;
  const rest = title.startsWith(prefix) ? title.slice(prefix.length) : title;
  return rest.charAt(0).toLocaleUpperCase(locale) + rest.slice(1);
}

/** What a section recommends at its end. A language may miss some of it. */
export function Links({ locale, section, without = [] }: { locale: Locale; section: EditorialSection; /** Collections that stand elsewhere. */ without?: readonly string[] }) {
  const { workflows, collections } = readDiscovery(locale);
  return (
    <SectionLinks
      links={[
        ...(section.workflowIds ?? []).flatMap(id => workflows.filter(workflow => workflow.id === id))
          .map(({ id, title, domain }) => ({ href: localePath(locale, `workflows/${id}/`), title, field: domain })),
        ...(section.collectionIds ?? []).flatMap(id => without.includes(id) ? [] : collections.filter(collection => collection.id === id))
          .map(({ id, title }) => ({ href: localePath(locale, `collections/${id}/`), title })),
      ]}
    />
  );
}

export function Answer({ locale, section, className }: { locale: Locale; section: EditorialSection; className?: string }) {
  return (
    <div className={className}>
      {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <Links locale={locale} section={section} />
    </div>
  );
}
