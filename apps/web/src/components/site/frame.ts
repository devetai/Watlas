import type { SiteHeaderLink, SiteHeaderProps } from "@watlas/design-system/components/site-header";
import type { FieldId } from "@watlas/design-system/primitives/sign";
import { homePath, LOCALES, type Locale, localePath, parsePath, translatedPath } from "../../i18n/locale";
import { headerTexts, languageNames } from "../../i18n/site";

export type FrameField = { id: FieldId; label: string; count: number };
export type FrameFacts = {
  /** Address of the page. Its language and the marked links follow from it. */
  path: string;
  /** Whether the other language has this page too. Left out: no link to another language. */
  exact?: boolean;
  fields: readonly FrameField[];
};

/**
 * What the header cannot know by itself, as one short text. It stands in the HTML of every page, and there each quote of an object takes
 * six bytes. Words and addresses that are the same everywhere come with the script, once.
 */
export function packFrame({ path, exact, fields }: FrameFacts): string {
  const values = [path, exact === undefined ? "" : Number(exact), ...fields.flatMap(({ id, label, count }) => [id, label, count])].map(String);
  if (values.some(value => value.includes("|"))) throw new Error("A value of the header holds the sign that parts the values");
  return values.join("|");
}

export type Frame = Pick<SiteHeaderProps, "home" | "pages" | "saved" | "language"> & {
  locale: Locale;
  fields: readonly (SiteHeaderProps["fields"][number] & Pick<FrameField, "count">)[];
};
/** Links of header and footer, with the mark for the page the reader is on. */
export function readFrame(packed: string): Frame {
  const [path = "", exact, ...rest] = packed.split("|");
  const { locale } = parsePath(path);
  const text = headerTexts[locale];
  const link = (to: string, label: string): SiteHeaderLink => {
    const href = localePath(locale, to);
    return { href, label, current: path === href ? "page" : path.startsWith(href) ? "location" : undefined };
  };
  const fields: Frame["fields"][number][] = [];
  for (let at = 0; at + 2 < rest.length; at += 3) {
    const [id = "", label = "", count] = rest.slice(at, at + 3);
    const { href, current } = link(`explore/${id}/`, label);
    fields.push({ id: id as FieldId, href, label, count: Number(count), current: current && true });
  }
  const other = exact ? LOCALES.find(name => name !== locale) : undefined;
  const same = other && exact === "1" ? translatedPath(path, other) : null;
  return {
    locale,
    home: { href: homePath(locale), label: text.home, current: path === homePath(locale) || undefined },
    pages: [link("explore/", text.explore), link("collections/", text.collections), link("guides/", text.guides), link("about/", text.about)],
    saved: link("my-workflows/", text.saved),
    fields,
    // The link speaks its own language. Without this page there, it leads to the library and says so.
    language: other && { href: same ?? localePath(other, "explore/"), lang: other, name: languageNames[other].name, label: same ? undefined : languageNames[other].library },
  };
}
