import { expect, it } from "vitest";
import { backupErrors, backupTexts } from "./backup";
import { controlTexts } from "./controls";
import { editorialTexts } from "./editorial";
import { exploreTexts } from "./explore";
import { LOCALES } from "./locale";
import { pageTexts } from "./pages";
import { savedTexts } from "./saved";
import { searchTexts } from "./search";
import { panelTexts } from "./panel";
import { siteTexts } from "./site";
import { storageTexts } from "./storage";
import { workflowTexts } from "./workflow";
import { workspaceTexts } from "./workspace";

const dictionaries: Record<string, Record<string, unknown>> = { backupErrors, backupTexts, controlTexts, editorialTexts, exploreTexts, pageTexts, panelTexts, savedTexts, searchTexts, siteTexts, storageTexts, workflowTexts, workspaceTexts };
const vietnamese = /[\u0103\u0111\u01A1\u01B0\u1EA0-\u1EF9]/i;

/** Every text with its path; a function counts with its source, which holds its literals. */
function texts(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string" || typeof value === "function") return [[path, String(value)]];
  return value && typeof value === "object" ? Object.entries(value).flatMap(([key, item]) => texts(item, `${path}.${key}`)) : [];
}

// The compiler checks that no text is missing. It cannot see an empty one or one left in Vietnamese.
it.each(Object.keys(dictionaries))("%s has every text in every language", name => {
  const dictionary = dictionaries[name] as Record<string, unknown>;
  expect(Object.keys(dictionary)).toEqual([...LOCALES]);
  const keys = texts(dictionary.vi).map(([path]) => path).sort();
  for (const locale of LOCALES) expect(texts(dictionary[locale]).map(([path]) => path).sort()).toEqual(keys);
  expect(texts(dictionary.en).filter(([, text]) => !text.trim() || vietnamese.test(text))).toEqual([]);
});
