import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { compareContent } from "../src/compare";
import { lintContent, parseDraft } from "../src/editorial";
import { checkChange } from "../src/gate";
import { importReviewedContent } from "../src/import-reviewed";
import { loadRelease, openTranslations, releaseRoot, reviewedTranslations, serializeCatalog } from "../src/index";
import { checkReviews, contentDigest, translationKeys, type Reviews } from "../src/reviews";
import { sourceFiles, sourceReviews } from "./support/source";
import { translate } from "./support/translate";

vi.setConfig({ testTimeout: 60_000 });
const root = join(releaseRoot, "..");
// Read from the content: a new workflow in one of these collections must not break the tests.
const collections = (JSON.parse(sourceFiles.get("discovery.json") ?? "{}") as { collections: { id: string; workflowIds: string[] }[] }).collections;
const members = (id: string) => collections.find(entry => entry.id === id)?.workflowIds ?? [];
const quality = members("developer-quality-toolkit");
const builder = members("ai-builder-essentials");
const creator = members("tech-creator-toolkit");
const ids = [...new Set([...quality, ...builder, ...creator])];
const published = sourceFiles;
const pages = { collections: ["developer-quality-toolkit", "ai-builder-essentials", "tech-creator-toolkit"], guides: ["using-watlas"] };
const complete = translate(published, ids, pages);
const recorded: Reviews = sourceReviews;
const people = { author: "ai:translator", technical: "ai:checker", editorial: "ai:editor", accepted: "devet-git", proposal: "maintainer" };
const review = (files: ReadonlyMap<string, string>, id: string) => ({ batch: "en", digest: contentDigest(files, id), technicalReview: "2026-12-28", editorialReview: "2026-12-28", reviewBy: "2027-03-28", freshnessRisk: "high" as const, people });
const reviewed = (files: ReadonlyMap<string, string>, keys = translationKeys(files)): Reviews => ({ ...recorded, ...Object.fromEntries(keys.map(id => [id, review(files, id)])) });

const sample = "safe-refactoring";
const text = `${sample}/en/text.json`;
const step = `${sample}/en/scope.mdx`;
const edit = (file: string, change: (source: string) => string, source = complete) => new Map(source).set(file, change(source.get(file) ?? ""));
const editJson = (file: string, change: (value: Record<string, never>) => void) => edit(file, source => { const value = JSON.parse(source); change(value); return JSON.stringify(value); });
const without = (file: string) => { const files = new Map(complete); files.delete(file); return files; };
const problems = (files: ReadonlyMap<string, string>) => lintContent(parseDraft(new Map(files)), recorded).map(({ workflow, rule, message }) => `${workflow} ${rule} ${message}`).join("\n");

const temporary: string[] = [];
afterEach(() => { for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true }); });
const scratch = () => { const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-translation-")); temporary.push(dir); return dir; };

/** All of a workflow but its words. */
const meaning = (workflow: object) => JSON.parse(JSON.stringify(workflow, (key, value) => ["title", "summary", "aliases", "label"].includes(key) ? undefined : value));

describe("translation contract", () => {
  it("takes words from the translation and everything else from the source", () => {
    const draft = parseDraft(complete);
    expect(problems(complete)).toBe("");
    const { en } = draft.translations;
    expect(en?.workflows.map(entry => entry.definition.id).sort()).toEqual([...ids].sort());
    expect(en?.collections.map(entry => entry.id)).toEqual(expect.arrayContaining(pages.collections));
    for (const { definition } of en?.workflows ?? []) {
      const source = draft.workflows.find(entry => entry.definition.id === definition.id)?.definition;
      // Progress is checked against exactly this: the language of a page cannot make it incompatible.
      expect(meaning(definition)).toEqual(meaning(source ?? {}));
      expect(definition.title).not.toBe(source?.title);
    }
  });
  it.each<[string, () => ReadonlyMap<string, string>, RegExp]>([
    ["a missing step", () => without(step), /scope\.mdx: not translated/],
    ["a step that the source does not have", () => new Map(complete).set(`${sample}/en/extra.mdx`, "x"), /Orphan file/],
    ["a missing label", () => editJson(text, value => { delete (value.nodes as Record<string, unknown>).start; }), /not translated: start/],
    ["an unknown key", () => editJson(text, value => { Object.assign(value, { progressVersion: 9 }); }), /progressVersion/],
    ["fewer prerequisites", () => editJson(text, value => { (value.prerequisites as string[]).pop(); }), /prerequisites/],
    ["an empty title", () => editJson(text, value => { Object.assign(value, { title: " " }); }), /title/],
    ["repeated keys", () => edit(text, source => source.replace("{", '{"title":"x",')), /Duplicate JSON keys/],
    ["another heading", () => edit(step, source => `${source}\n## More\n\nText.\n`), /differ from the source/],
    ["another external link", () => edit(step, source => `${source}\n[x](https://example.com/)\n`), /differ from the source/],
    ["code in another language", () => edit(step, source => `${source}\n\`\`\`js\n1\n\`\`\`\n`), /differ from the source/],
    ["a component that the source does not have", () => edit(step, source => `${source}\n<Warning title="x">\n\nText.\n\n</Warning>\n`), /differ from the source/],
    ["unsafe MDX", () => edit(step, source => `${source}\n<script>x</script>\n`), /scope\.mdx/],
    ["Vietnamese that nobody translated", () => edit(step, source => source.replace(/^(?=[A-Z])/m, "Một câu. ")), /untranslated/],
    ["words with letters that other languages rarely use", () => editJson(text, value => { (value as unknown as { nodes: { end: { label: string } } }).nodes.end.label = "Cũng theo nghĩa"; }), /untranslated/],
    ["a word after a tab", () => editJson(text, value => { (value as unknown as { nodes: { end: { label: string } } }).nodes.end.label = "End\tlà"; }), /untranslated/],
    ["a label copied from the source, whose accents other languages use too", () => editJson(text, value => { (value as unknown as { nodes: { end: { label: string } } }).nodes.end.label = "Hoàn thành"; }), /untranslated/],
    ["a link to a page without a translation", () => edit(step, source => source.replace(/^(?=[A-Z])/m, "[x](/en/workflows/lcp-improvement/) ")), /Unknown internal page/],
    ["a link to the page in the other language", () => edit(step, source => source.replace(/^(?=[A-Z])/m, "[x](/vi/workflows/rag-design/) ")), /Unknown internal page/],
    ["a collection with a workflow that is missing", () => translate(published, ids.slice(1), pages), new RegExp(`workflows without a translation: ${ids[0]}`)],
    ["a page that the source does not have", () => editJson("discovery.en.json", value => { Object.assign(value.guides, { other: { title: "x" } }); }), /not in the source/],
    ["a guide with fewer sections", () => editJson("discovery.en.json", value => { (value.guides as Record<string, { sections: unknown[] }>)["using-watlas"]?.sections.pop(); }), /sections of the source/],
  ])("refuses %s", (_, files, message) => { expect(problems(files())).toMatch(message); });
  it("never fills a gap with Vietnamese", () => {
    const draft = parseDraft(without(step));
    expect(draft.translations.en?.workflows.some(entry => entry.definition.id === sample)).toBe(false);
  });
});

describe("review of translations", () => {
  const files = complete;
  it("needs a record for every translation, by three different names", () => {
    const workflowIds = parseDraft(files).workflows.map(entry => entry.definition.id);
    const check = (reviews: Reviews) => checkReviews(files, workflowIds, reviews).map(issue => `${issue.workflow}: ${issue.message}`);
    expect(translationKeys(files)).toContain(`${sample}@en`);
    expect(check(reviewed(files))).toEqual([]);
    expect(check(recorded)).toHaveLength(ids.length + 1);
    const change = (entry: object) => check({ ...reviewed(files), [`${sample}@en`]: { ...review(files, `${sample}@en`), ...entry } })[0];
    expect(change({ people: { ...people, editorial: "ai:translator" } })).toMatch(/three different/);
    expect(change({ people: { ...people, accepted: "someone" } })).toMatch(/listed maintainer/);
    expect(change({ people: undefined })).toMatch(/Record who/);
    expect(change({ exceptions: ["decision"] })).toMatch(/no exceptions/);
    // The author of a source stays a person.
    expect(checkReviews(files, workflowIds, { ...reviewed(files), [sample]: { ...review(files, sample) } })[0]?.message).toMatch(/a person answers/);
    expect(check({ ...reviewed(files), "lcp-improvement@en": review(files, `${sample}@en`) })).toEqual(["lcp-improvement@en: Review of a translation that does not exist. Remove the record with content:unstamp"]);
  });
  it("ends when the translation or its source changes, and leaves the record of the source alone", () => {
    const key = `${sample}@en`;
    expect(contentDigest(edit(step, source => `${source} `), key)).not.toBe(contentDigest(files, key));
    expect(contentDigest(edit(`${sample}/vi/scope.mdx`, source => `${source} `), key)).not.toBe(contentDigest(files, key));
    expect(contentDigest(files, sample)).toBe(contentDigest(published, sample));
    expect(contentDigest(files, "discovery.json")).toBe(contentDigest(published, "discovery.json"));
    expect(contentDigest(edit("discovery.json", source => source.replace("Cách sử dụng Watlas", "Dùng Watlas")), "discovery.json@en")).not.toBe(contentDigest(files, "discovery.json@en"));
  });
  it("shows only what is reviewed, and opens a language only as a whole", () => {
    const { translations } = parseDraft(files);
    const open = (keys: string[]) => reviewedTranslations(files, translations, reviewed(files, keys)).en;
    const all = translationKeys(files);
    expect(open(all)?.workflows).toHaveLength(ids.length);
    expect(open([])).toBeUndefined();
    const waiting = open(all.filter(key => key !== `${sample}@en`));
    expect(waiting?.workflows.some(entry => entry.definition.id === sample)).toBe(false);
    expect(waiting?.details.some(entry => entry.id === sample)).toBe(false);
    expect(waiting?.collections.map(entry => entry.id)).not.toContain("developer-quality-toolkit");
    // No collections and guides, or a domain without anything: the menus would lead nowhere.
    expect(open(all.filter(key => key !== "discovery.json@en"))).toBeUndefined();
    expect(openTranslations(translations, key => !creator.some(id => key === `${id}@en`))).toEqual({});
  });
  it("keeps the source and every translation apart in comparisons", () => {
    expect(compareContent(published, complete)).toMatchObject({ added: [], changed: [], issues: [], pagesChanged: false, translations: expect.arrayContaining([`${sample}@en`, "discovery.json@en"]) });
    expect(compareContent(complete, edit(step, source => `${source} `))).toMatchObject({ changed: [], issues: [], translations: [`${sample}@en`] });
    expect(compareContent(complete, published).issues.length).toBe(0);
    expect(compareContent(complete, published).withdrawn).toHaveLength(1 + ids.length + pages.collections.length + pages.guides.length);
    // Without its only guide the whole language closes: all its pages are named, not only the guide.
    const closed = compareContent(complete, editJson("discovery.en.json", value => { (value as unknown as { guides: object }).guides = {}; })).withdrawn;
    expect(closed).toHaveLength(1 + ids.length + pages.collections.length + pages.guides.length);
    expect(closed[0]).toBe('every page in "en"');
    expect(compareContent(published, complete).withdrawn).toEqual([]);
  });
});

describe("publication of a translation", () => {
  const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args], { encoding: "utf8" }).trim();
  const put = (dir: string, files: ReadonlyMap<string, string>) => { for (const [file, data] of files) { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), data); } };
  const digests = (files: ReadonlyMap<string, string>) => Object.fromEntries([...files].map(([file, data]) => [file, createHash("sha256").update(data).digest("hex")]));
  it("imports from the content repository and appears in the catalog only with its reviews", () => {
    const [source, platform] = [scratch(), scratch()];
    put(join(source, "content"), complete);
    for (const [from, to] of [["packages/contracts/src/workflow.v1.schema.json", "workflow.v1.schema.json"], ["packages/search/src/taxonomy.json", "taxonomy.vi.json"]] as const) {
      mkdirSync(join(source, "schemas"), { recursive: true });
      cpSync(join(root, from), join(source, "schemas", to));
      mkdirSync(dirname(join(platform, from)), { recursive: true });
      cpSync(join(root, from), join(platform, from));
    }
    mkdirSync(join(platform, "packages/content-pipeline"), { recursive: true });
    git(source, "init", "-q", "-b", "main"); git(source, "add", "."); git(source, "commit", "-qm", "accepted");
    expect(importReviewedContent(platform, source, git(source, "rev-parse", "HEAD"))).toBe(parseDraft(published).workflows.length);
    const release = join(platform, "content-release");
    expect(existsSync(join(release, text))).toBe(true);
    const pin = JSON.parse(readFileSync(join(platform, "packages/content-pipeline/release.json"), "utf8"));
    expect(loadRelease(release, pin).translations.en?.workflows).toHaveLength(ids.length);
    const catalog = (reviews: Reviews) => JSON.parse(serializeCatalog(release, pin, reviews));
    expect(catalog(recorded).translations).toEqual({});
    const { en } = catalog(reviewed(complete)).translations;
    expect(en.discovery.documents.every((entry: { href: string }) => entry.href.startsWith("/en/"))).toBe(true);
    expect(JSON.stringify(en)).not.toContain("/vi/");
  });
  it("passes the gate with its reviews, and not without them or without a new revision", () => {
    const dir = scratch();
    const [pin, reviews] = ["packages/content-pipeline/release.json", "packages/content-pipeline/reviews.json"];
    const state = (files: ReadonlyMap<string, string>, records: Reviews, revision: string) => {
      put(join(dir, "content-release"), files);
      put(dir, new Map([[pin, JSON.stringify({ sourceRevision: revision.repeat(40), files: digests(files) })], [reviews, JSON.stringify(records)]]));
      git(dir, "add", "-A"); git(dir, "commit", "-q", "--allow-empty", "-m", "x");
      return checkChange(dir, "main", "change");
    };
    git(dir, "init", "-q", "-b", "main");
    git(dir, "commit", "-q", "--allow-empty", "-m", "base"); git(dir, "branch", "change");
    put(join(dir, "content-release"), published);
    put(dir, new Map([[pin, JSON.stringify({ sourceRevision: "a".repeat(40), files: digests(published) })], [reviews, JSON.stringify(recorded)]]));
    git(dir, "add", "-A"); git(dir, "commit", "-qm", "published"); git(dir, "checkout", "-q", "-B", "change");
    expect(state(complete, recorded, "b").issues.map(issue => issue.message)).toContain("No recorded review");
    expect(state(complete, reviewed(complete), "a").issues.map(issue => issue.message)).toEqual(["The text changed but the source revision did not"]);
    expect(state(complete, reviewed(complete), "b")).toMatchObject({ published: true, issues: [], comparison: { translations: expect.arrayContaining([`${sample}@en`]) } });
  });
});
