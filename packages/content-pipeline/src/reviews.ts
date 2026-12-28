import { createHash } from "node:crypto";
import { EXEMPTABLE, type Issue } from "./editorial";
import founding from "../founding-reviews.json" with { type: "json" };
import { TRANSLATION_LOCALES, type TranslationLocale } from "./limits";
import maintainers from "../maintainers.json" with { type: "json" };

// Review records decide what may be published. Rules: docs/community/CONTRIBUTION_PIPELINE.md.

export type People = { author: string; technical: string; editorial: string; accepted: string; proposal: string };
export type Review = {
  batch: string;
  digest: string;
  technicalReview: string;
  editorialReview: string;
  reviewBy: string;
  freshnessRisk: "low" | "medium" | "high";
  exceptions?: string[];
  people?: People;
};
export type Reviews = Record<string, Review>;

/** The record of a translation stands beside that of its source: `rag-design@en`. */
export const translationKey = (id: string, locale: TranslationLocale) => `${id}@${locale}`;
/** The translations a set of files holds, by review key. */
export const translationKeys = (files: ReadonlyMap<string, string>): string[] => TRANSLATION_LOCALES.flatMap(locale => [
  ...new Set([...files.keys()].flatMap(file => file.split("/")[1] === locale ? [translationKey(file.slice(0, file.indexOf("/")), locale)] : [])),
  ...(files.has(`discovery.${locale}.json`) ? [translationKey(PAGES, locale)] : []),
]);

/** Collections and guides are published text too. They share one review record. */
export const PAGES = "discovery.json";

const person = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const assistant = /^ai:[a-z0-9-]{1,40}$/;
const proposal = /^(?:maintainer|(?:[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100})?#[1-9]\d{0,8})$/;
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** Identifies exactly what was reviewed: graph, step text and discovery metadata of a
 * workflow, or every collection and guide. */
export function contentDigest(files: ReadonlyMap<string, string>, id: string): string {
  const discovery = JSON.parse(files.get(PAGES) ?? "{}") as { workflows?: Record<string, unknown>; collections?: { id: string }[]; guides?: { id: string }[] };
  const [source = "", locale] = id.split("@");
  // A translation was compared with its source, so both decide: when the source changes, it must be read again.
  if (locale !== undefined) {
    if (source === PAGES) {
      const text = JSON.parse(files.get(`discovery.${locale}.json`) ?? "{}") as Record<"collections" | "guides", Record<string, unknown> | undefined>;
      return sha256(JSON.stringify([locale, text, ...(["collections", "guides"] as const).map(kind => (discovery[kind] ?? []).filter(entry => Object.hasOwn(text[kind] ?? {}, entry.id)))]));
    }
    const own = [...files].filter(([file]) => file.startsWith(`${source}/${locale}/`)).sort(([a], [b]) => a < b ? -1 : 1);
    if (!own.length) throw new Error(`Unknown translation ${id}`);
    return sha256(JSON.stringify([locale, own.map(([file, data]) => [file, sha256(data)]), contentDigest(files, source)]));
  }
  if (id === PAGES) return sha256(JSON.stringify([discovery.collections ?? null, discovery.guides ?? null]));
  const own = [...files].filter(([file]) => file === `${id}/workflow.json` || file.startsWith(`${id}/vi/`)).sort(([a], [b]) => a < b ? -1 : 1);
  if (!own.length) throw new Error(`Unknown workflow ${id}`);
  return sha256(JSON.stringify([own.map(([file, data]) => [file, sha256(data)]), discovery.workflows?.[id] ?? null]));
}

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** Who wrote, reviewed and accepted. Nobody reviews their own text, and only a maintainer accepts. */
function peopleProblem(people: People, translation: boolean): string {
  const { author, technical, editorial, accepted } = people;
  const names = [author, technical, editorial].map(name => String(name).toLowerCase());
  // The author of the source answers for what is said. An assistant may put it into another language.
  if (!person.test(author) && !(translation && assistant.test(author))) return "The author must be a GitHub account: a person answers for the text";
  if (![technical, editorial].every(name => person.test(name) || assistant.test(name))) return "A reviewer must be a GitHub account or ai:<name>";
  if (new Set(names).size !== 3) return "Author, technical reviewer and editorial reviewer must be three different people";
  if (!maintainers.some(name => name.toLowerCase() === String(accepted).toLowerCase())) return "Only a listed maintainer accepts content";
  if (!proposal.test(people.proposal)) return "Name the accepted proposal: #<issue>, <owner>/<repository>#<issue> or maintainer";
  return "";
}

/** The longest time until the next look, in months. */
const interval = { low: 12, medium: 6, high: 3 };
function latestReview(review: Review): string {
  const date = new Date(review.technicalReview > review.editorialReview ? review.technicalReview : review.editorialReview);
  date.setUTCMonth(date.getUTCMonth() + (interval[review.freshnessRisk] ?? 0));
  return date.toISOString().slice(0, 10);
}

/** Whether this exact text, with this exact source, has a complete record. */
export const hasReview = (files: ReadonlyMap<string, string>, id: string, reviews: Reviews): boolean => !recordProblems(files, id, reviews).length;

function recordProblems(files: ReadonlyMap<string, string>, id: string, reviews: Reviews): string[] {
  const review = Object.hasOwn(reviews, id) ? reviews[id] : undefined;
  if (!review) return ["No recorded review"];
  const problems: string[] = [];
  const translation = id.includes("@");
  if (review.digest !== contentDigest(files, id)) problems.push(translation ? "The translation or its source changed after the recorded review" : "Content changed after its recorded review");
  if (!isDate(review.technicalReview) || !isDate(review.editorialReview) || !isDate(review.reviewBy)) problems.push("Invalid review date");
  else if (review.reviewBy <= review.technicalReview || review.reviewBy <= review.editorialReview) problems.push("The next review must be after the last one");
  else if (Object.hasOwn(interval, review.freshnessRisk) && review.reviewBy > latestReview(review)) problems.push(`The next review is too late for risk ${review.freshnessRisk}: at most ${interval[review.freshnessRisk]} months`);
  if (!review.batch || !["low", "medium", "high"].includes(review.freshnessRisk)) problems.push("Invalid batch or freshness risk");
  if (translation ? review.exceptions : review.exceptions?.some(rule => !EXEMPTABLE.includes(rule))) problems.push(translation ? "A translation has no exceptions of its own" : "Exception for a rule that has none");
  // Reviews from before people were recorded stay valid for exactly that text.
  const problem = review.people ? peopleProblem(review.people, translation)
    : (founding as Record<string, string>)[id] === review.digest ? "" : "Record who wrote, reviewed and accepted this text";
  return problem ? [...problems, problem] : problems;
}

/** Everything published needs a review of exactly its current content. */
export function checkReviews(files: ReadonlyMap<string, string>, workflowIds: readonly string[], reviews: Reviews): Issue[] {
  const issues: Issue[] = [];
  const ids = [...workflowIds, PAGES, ...translationKeys(files)];
  const report = (workflow: string, text: string) => issues.push({ workflow, rule: "review", message: text });
  for (const id of Object.keys(reviews)) if (!ids.includes(id)) report(id, id.includes("@") ? "Review of a translation that does not exist. Remove the record with content:unstamp" : "Review of an unknown workflow");
  for (const id of ids) for (const problem of recordProblems(files, id, reviews)) report(id, problem);
  return issues;
}

/** Workflows whose next review date has come. Reported, never a build failure:
 * the same commit must build the same way on every day. */
export function dueReviews(reviews: Reviews, today: string): string[] {
  return Object.entries(reviews).filter(([, review]) => review.reviewBy <= today)
    .sort(([, a], [, b]) => a.reviewBy < b.reviewBy ? -1 : 1).map(([id, review]) => `${id} (${review.reviewBy})`);
}
