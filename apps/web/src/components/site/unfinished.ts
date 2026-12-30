import { type Locale, localePath } from "../../i18n/locale";
import { dataClient } from "../../lib/data-client";
import { unfinishedIds } from "../../lib/stored-progress";
import { readRecent, sortByRecent } from "../../lib/recent";

export type Unfinished = { id: string; href: string; title: string };

/**
 * Workflows the reader has begun, the last one first. Only those that the catalog of this language names: a workflow that left the
 * library or has no translation leads nowhere. Without storage or without the catalog there is nothing to offer.
 */
export async function readUnfinished(locale: Locale): Promise<Unfinished[]> {
  try {
    const ids = sortByRecent(unfinishedIds(localStorage), id => id, readRecent(localStorage));
    if (!ids.length) return [];
    const titles = new Map((await dataClient(locale).catalog()).workflows.map(({ id, title }) => [id, title]));
    return ids.flatMap(id => {
      const title = titles.get(id);
      return title === undefined ? [] : [{ id, title, href: localePath(locale, `workflows/${id}/#workflow-workspace`) }];
    });
  } catch {
    return [];
  }
}
