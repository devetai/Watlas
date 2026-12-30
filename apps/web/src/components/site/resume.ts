import type { Locale } from "../../i18n/locale";
import { searchTexts } from "../../i18n/search";
import { readUnfinished } from "./unfinished";

/** The workflow of the last visit, for the menu of a phone. */
export async function readResume(locale: Locale): Promise<{ href: string; label: string } | undefined> {
  const [latest] = await readUnfinished(locale);
  return latest && { href: latest.href, label: searchTexts[locale].resume(latest.title) };
}
