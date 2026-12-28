import { createHash } from "node:crypto";
import { EXEMPTABLE, type Issue } from "./editorial";
import founding from "../founding-reviews.json" with { type: "json" };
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

/** Collections and guides are published text too. They share one review record. */
export const PAGES = "discovery.json";

const person = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const assistant = /^ai:[a-z0-9-]{1,40}$/;
const proposal = /^(?:maintainer|(?:[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100})?#[1-9]\d{0,8})$/;
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** Identifies exactly what was reviewed: graph, step text and discovery metadata of a
 * workflow, or every collection and guide. */
export function contentDigest(files: ReadonlyMap<string, string>, id: string): string {
  const discovery = JSON.parse(files.get(PAGES) ?? "{}") as { workflows?: Record<string, unknown>; collections?: unknown; guides?: unknown };
  if (id === PAGES) return sha256(JSON.stringify([discovery.collections ?? null, discovery.guides ?? null]));
  const own = [...files].filter(([file]) => file.startsWith(`${id}/`)).sort(([a], [b]) => a < b ? -1 : 1);
  if (!own.length) throw new Error(`Unknown workflow ${id}`);
  return sha256(JSON.stringify([own.map(([file, data]) => [file, sha256(data)]), discovery.workflows?.[id] ?? null]));
}

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

/** Who wrote, reviewed and accepted. Nobody reviews their own text, and only a maintainer accepts. */
function peopleProblem(people: People): string {
  const { author, technical, editorial, accepted } = people;
  const names = [author, technical, editorial].map(name => String(name).toLowerCase());
  if (!person.test(author)) return "The author must be a GitHub account: a person answers for the text";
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

/** Everything published needs a review of exactly its current content. */
export function checkReviews(files: ReadonlyMap<string, string>, workflowIds: readonly string[], reviews: Reviews): Issue[] {
  const issues: Issue[] = [];
  const ids = [...workflowIds, PAGES];
  const report = (workflow: string, text: string) => issues.push({ workflow, rule: "review", message: text });
  for (const id of Object.keys(reviews)) if (!ids.includes(id)) report(id, "Review of an unknown workflow");
  for (const id of ids) {
    const review = Object.hasOwn(reviews, id) ? reviews[id] : undefined;
    if (!review) { report(id, "No recorded review"); continue; }
    if (review.digest !== contentDigest(files, id)) report(id, "Content changed after its recorded review");
    if (!isDate(review.technicalReview) || !isDate(review.editorialReview) || !isDate(review.reviewBy)) report(id, "Invalid review date");
    else if (review.reviewBy <= review.technicalReview || review.reviewBy <= review.editorialReview) report(id, "The next review must be after the last one");
    else if (Object.hasOwn(interval, review.freshnessRisk) && review.reviewBy > latestReview(review)) report(id, `The next review is too late for risk ${review.freshnessRisk}: at most ${interval[review.freshnessRisk]} months`);
    if (!review.batch || !["low", "medium", "high"].includes(review.freshnessRisk)) report(id, "Invalid batch or freshness risk");
    if (review.exceptions?.some(rule => !EXEMPTABLE.includes(rule))) report(id, "Exception for a rule that has none");
    // Reviews from before people were recorded stay valid for exactly that text.
    const problem = review.people ? peopleProblem(review.people)
      : (founding as Record<string, string>)[id] === review.digest ? "" : "Record who wrote, reviewed and accepted this text";
    if (problem) report(id, problem);
  }
  return issues;
}

/** Workflows whose next review date has come. Reported, never a build failure:
 * the same commit must build the same way on every day. */
export function dueReviews(reviews: Reviews, today: string): string[] {
  return Object.entries(reviews).filter(([, review]) => review.reviewBy <= today)
    .sort(([, a], [, b]) => a.reviewBy < b.reviewBy ? -1 : 1).map(([id, review]) => `${id} (${review.reviewBy})`);
}
