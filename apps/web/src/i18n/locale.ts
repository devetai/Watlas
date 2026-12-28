/** Languages of the site. Vietnamese is the source and always published; another one appears only with
 * reviewed content (ADR-021). Everything a language needs beyond its texts stands here. */
export const LOCALES = ["vi", "en"] as const;
export type Locale = typeof LOCALES[number];
export const SOURCE_LOCALE: Locale = "vi";

export const localeInfo: Record<Locale, { name: string; openGraph: string; home: string }> = {
  // The Vietnamese home page keeps the address it has always had.
  vi: { name: "Tiếng Việt", openGraph: "vi_VN", home: "/" },
  en: { name: "English", openGraph: "en_US", home: "/en/" },
};

/** One text per language. The compiler refuses a missing language or a missing text. */
export type Texts<T> = Record<Locale, T>;

export const homePath = (locale: Locale) => localeInfo[locale].home;
/** `path` starts without a slash: `localePath("en", "explore/")`. */
export const localePath = (locale: Locale, path: string) => `/${locale}/${path}`;

/** The language of a page address and the rest of it; the home page has an empty rest. */
export function parsePath(pathname: string): { locale: Locale; rest: string } {
  if (pathname === "/") return { locale: SOURCE_LOCALE, rest: "" };
  const locale = LOCALES.find(name => pathname.startsWith(`/${name}/`));
  return locale ? { locale, rest: pathname.slice(locale.length + 2) } : { locale: SOURCE_LOCALE, rest: pathname.slice(1) };
}

/** The same page in another language, or null: page 2 of a list holds other entries in every language. */
export function translatedPath(pathname: string, target: Locale): string | null {
  const { rest } = parsePath(pathname);
  if (/(?:^|\/)page\/\d+\/$/.test(rest)) return null;
  return rest ? localePath(target, rest) : homePath(target);
}

const numbers = Object.fromEntries(LOCALES.map(locale => [locale, new Intl.NumberFormat(locale)])) as Record<Locale, Intl.NumberFormat>;
const plurals = new Intl.PluralRules("en");
export const formatNumber = (locale: Locale, value: number) => numbers[locale].format(value);
/** English counts: `counted(1, "step")`, `counted(3, "step")`. Vietnamese has one form. */
export const counted = (value: number, one: string, other = `${one}s`) => `${formatNumber("en", value)} ${plurals.select(value) === "one" ? one : other}`;
export const formatMinutes = (locale: Locale, minutes: number) => locale === "vi" ? `${formatNumber(locale, minutes)} phút` : `${formatNumber(locale, minutes)} min`;
