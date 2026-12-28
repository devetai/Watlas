import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { compareContent } from "../src/compare";
import { EXEMPTABLE, loadDraft } from "../src/editorial";
import { checkChange } from "../src/gate";
import { describeIssues, HINTS } from "../src/hints";
import { assertAccepted, importReviewedContent } from "../src/import-reviewed";
import { releaseRoot } from "../src/index";
import { contentDigest, type Reviews } from "../src/reviews";
import { sourceFiles, sourceReviews, writeFiles } from "./support/source";

vi.setConfig({ testTimeout: 60_000 });
const root = join(releaseRoot, "..");
const sample = "safe-refactoring";
const step = `${sample}/vi/scope.mdx`;
const temporary: string[] = [];
afterEach(() => { for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function scratch() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-contribution-"));
  temporary.push(dir);
  return dir;
}
const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args], { encoding: "utf8" }).trim();
const published = sourceFiles;
const edited = (file: string, change: (source: string) => string) => new Map(published).set(file, change(published.get(file) ?? ""));
const bump = (source: string) => source.replace(/"version": "(\d+)\.(\d+)\.\d+"/, '"version": "$1.$2.99"');

describe("comparison with the published version", () => {
  const rules = (files: Map<string, string>) => compareContent(published, files).issues.map(issue => issue.rule);
  const graph = `${sample}/workflow.json`;
  it("accepts new text with a newer version, and nothing else silently", () => {
    expect(compareContent(published, published)).toEqual({ added: [], changed: [], removed: [], translations: [], withdrawn: [], pagesChanged: false, resets: [], issues: [] });
    const text = edited(step, source => `${source}\nThêm một câu.\n`);
    expect(rules(text)).toEqual(["version"]);
    expect(compareContent(published, text.set(graph, bump(published.get(graph) ?? "")))).toMatchObject({ changed: [sample], issues: [] });
  });
  it("protects saved progress", () => {
    const required = (source: string) => bump(source).replace('"required": true', '"required": false');
    expect(rules(edited(graph, required))).toEqual(["graph-change"]);
    const restarted = (source: string) => required(source).replace(/"progressVersion": (\d+)/, (_, n) => `"progressVersion": ${Number(n) + 1}`);
    expect(rules(edited(graph, restarted))).toEqual(["version"]);
    expect(compareContent(published, edited(graph, source => restarted(source).replace(/"version": "[\d.]+"/, '"version": "9.0.0"')))).toMatchObject({ resets: [sample], issues: [] });
    expect(rules(edited(graph, source => bump(source).replace(/"progressVersion": \d+/, '"progressVersion": 0')))).toEqual(["graph-change"]);
  });
  it("protects addresses of workflows, collections and guides", () => {
    const without = new Map([...published].filter(([file]) => !file.startsWith(`${sample}/`)));
    expect(rules(without)).toEqual(["removed"]);
    expect(rules(edited("discovery.json", source => { const data = JSON.parse(source); data.collections.pop(); data.guides[0].id = "moi"; return JSON.stringify(data); }))).toEqual(["removed", "removed"]);
  });
});

describe("content gate", () => {
  const pinPath = "packages/content-pipeline/release.json";
  const reviewsPath = "packages/content-pipeline/reviews.json";
  let template = "";
  beforeAll(() => {
    template = mkdtempSync(join(realpathSync(tmpdir()), "watlas-gate-"));
    git(template, "init", "-q", "-b", "main");
    writeFiles(join(template, "content-release"), published);
    const pin = JSON.parse(readFileSync(join(root, pinPath), "utf8"));
    pin.files = Object.fromEntries(Object.entries(pin.files).filter(([file]) => published.has(file)));
    writeFiles(template, new Map([[pinPath, JSON.stringify(pin)], [reviewsPath, JSON.stringify(sourceReviews)]]));
    git(template, "add", "-A"); git(template, "commit", "-qm", "published");
  });
  afterAll(() => rmSync(template, { recursive: true, force: true }));
  function repository() {
    const dir = join(scratch(), "repository");
    git(template, "clone", "-q", "--shared", template, dir);
    const write = (path: string, data: string) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), data); };
    const commit = () => { git(dir, "add", "-A"); git(dir, "commit", "-qm", "x"); };
    git(dir, "checkout", "-qb", "change");
    /** What an honest maintainer does: new text, new pin and a complete review. */
    const publish = (files: Map<string, string>, people?: object, repin = true) => {
      const pin = JSON.parse(readFileSync(join(dir, pinPath), "utf8"));
      const reviews = JSON.parse(readFileSync(join(dir, reviewsPath), "utf8")) as Reviews;
      for (const [file, data] of files) if (published.get(file) !== data) {
        write(`content-release/${file}`, data);
        pin.files[file] = createHash("sha256").update(data).digest("hex");
      }
      if (repin) pin.sourceRevision = "a".repeat(40);
      write(pinPath, JSON.stringify(pin));
      const review = reviews[sample];
      if (review && people) reviews[sample] = { ...review, digest: contentDigest(files, sample), people } as Reviews[string];
      write(reviewsPath, JSON.stringify(reviews));
    };
    const verdict = () => { commit(); return checkChange(dir, "main", "change"); };
    return { dir, write, publish, verdict };
  }
  const people = { author: "writer", technical: "checker", editorial: "ai:editor", accepted: "devet-git", proposal: "#3" };
  const newText = () => edited(step, source => `${source}\nThêm một câu.\n`).set(`${sample}/workflow.json`, bump(published.get(`${sample}/workflow.json`) ?? ""));

  it("lets reviewed and accepted text through, and changes without content", () => {
    const { dir, write, publish, verdict } = repository();
    write("scripts/tool.mjs", "x");
    expect(verdict()).toEqual({ published: false, records: [], notices: [], issues: [] });
    git(dir, "checkout", "-q", "-B", "change", "main");
    publish(newText(), people);
    expect(verdict()).toMatchObject({ published: true, records: [sample], notices: [], issues: [], comparison: { changed: [sample] } });
  });
  it.each<[string, RegExp, (repo: ReturnType<typeof repository>) => void]>([
    ["text without a review", /changed after its recorded review/, repo => repo.publish(newText())],
    ["a review by the author", /three different/, repo => repo.publish(newText(), { ...people, technical: "writer" })],
    ["acceptance by someone else", /listed maintainer/, repo => repo.publish(newText(), { ...people, accepted: "writer" })],
    ["an edit that skipped the import", /only changed by content:import/, repo => repo.write(`content-release/${step}`, "Khác")],
    ["an old source revision", /source revision did not/, repo => repo.publish(newText(), people, false)],
    ["new rules in the same change", /Changed together/, repo => { repo.publish(newText(), people); repo.write("packages/content-pipeline/src/editorial.ts", "export {}"); }],
    ["a new maintainer in the same change", /Changed together/, repo => { repo.publish(newText(), people); repo.write("packages/content-pipeline/maintainers.json", '["writer"]'); }],
    ["instructions for agents beside the text", /Changed together/, repo => { repo.publish(newText(), people); repo.write("docs/delivery/AGENTS.md", "x"); }],
    ["other instruction files", /Changed together/, repo => { repo.publish(newText(), people); repo.write("docs/delivery/CLAUDE.local.md", "x"); }],
    ["a link among the reports", /Not a regular file/, repo => { repo.publish(newText(), people); repo.write("docs/delivery/a.txt", ""); rmSync(join(repo.dir, "docs/delivery/a.txt")); symlinkSync("/etc/hostname", join(repo.dir, "docs/delivery/x.md")); }],
    ["a review from the future", /after the commit/, repo => {
      repo.publish(newText(), people);
      const reviews = JSON.parse(readFileSync(join(repo.dir, reviewsPath), "utf8"));
      Object.assign(reviews[sample], { technicalReview: "2998-01-01", editorialReview: "2998-01-01", reviewBy: "2998-02-01" });
      repo.write(reviewsPath, JSON.stringify(reviews));
    }],
    ["new dates without people", /must name its people/, repo => {
      const reviews = JSON.parse(readFileSync(join(repo.dir, reviewsPath), "utf8"));
      reviews[sample].technicalReview = "2026-12-01";
      delete reviews[sample].people;
      repo.write(reviewsPath, JSON.stringify(reviews));
    }],
    ["a new exception", /New exception/, repo => {
      const reviews = JSON.parse(readFileSync(join(repo.dir, reviewsPath), "utf8"));
      reviews[sample].exceptions = [EXEMPTABLE[0]];
      repo.write(reviewsPath, JSON.stringify(reviews));
    }],
  ])("stops %s", (_, message, change) => {
    const repo = repository();
    change(repo);
    expect(describeIssues(repo.verdict().issues)).toMatch(message);
  });
  it("lets a revert restore an earlier release, and says so", () => {
    const { dir, publish, verdict } = repository();
    publish(newText(), people);
    expect(verdict().issues).toEqual([]);
    git(dir, "checkout", "-q", "main"); git(dir, "merge", "-q", "--ff-only", "change"); git(dir, "checkout", "-q", "change");
    git(dir, "revert", "--no-edit", "HEAD");
    expect(checkChange(dir, "main", "change")).toMatchObject({ issues: [], notices: [expect.stringMatching(/earlier release is restored/)] });
    // Its source revision may belong to a history that the content repository no longer has.
    expect(checkChange(dir, "main", "change", scratch()).issues).toEqual([]);
    // Old text under a new story is not a revert.
    git(dir, "reset", "-q", "--hard", "main");
    publish(new Map([[step, `${published.get(step)}\nKhác.\n`]]), people);
    expect(verdict().issues.length).toBeGreaterThan(0);
  });
  it("counts only states of main as earlier releases, and no date that a commit invents", () => {
    const { dir, write, publish, verdict } = repository();
    publish(newText()); // no review
    verdict();
    const state = git(dir, "rev-parse", "HEAD");
    git(dir, "revert", "--no-edit", "HEAD"); write("scripts/tool.mjs", "x"); verdict();
    git(dir, "checkout", "-q", "main"); git(dir, "merge", "-q", "--no-ff", "--no-edit", "change"); git(dir, "checkout", "-q", "change");
    git(dir, "checkout", state, "--", "content-release", pinPath, reviewsPath);
    expect(verdict().issues.length).toBeGreaterThan(0);

    git(dir, "reset", "-q", "--hard", "main");
    publish(newText(), people);
    const reviews = JSON.parse(readFileSync(join(dir, reviewsPath), "utf8"));
    Object.assign(reviews[sample], { technicalReview: "2098-01-01", editorialReview: "2098-01-01", reviewBy: "2098-02-01" });
    write(reviewsPath, JSON.stringify(reviews));
    git(dir, "add", "-A");
    execFileSync("git", ["-C", dir, "-c", "user.name=T", "-c", "user.email=t@example.invalid", "commit", "-qm", "x"], { env: { ...process.env, GIT_COMMITTER_DATE: "2098-02-01T00:00:00Z" } });
    expect(checkChange(dir, "main", "change").issues.map(issue => issue.message)).toEqual(["The review date is after the commit"]);
  });
  it("accepts a first record only for published text from the closed founding list, and only once", () => {
    const { dir, write, verdict } = repository();
    const founding = JSON.parse(readFileSync(join(root, "packages/content-pipeline/founding-reviews.json"), "utf8")) as Record<string, string>;
    const reviews: Reviews = sourceReviews;
    // Any text that was not republished since: the test must also hold after content releases.
    const id = Object.keys(founding).find(name => name !== "discovery.json" && !reviews[name]?.exceptions && contentDigest(published, name) === founding[name]) ?? "";
    expect(id).not.toBe("");
    const { [id]: _, ...without } = reviews;
    const add = (change: object) => {
      write(reviewsPath, JSON.stringify({ ...without, [id]: { batch: "b", digest: founding[id], technicalReview: "2026-12-01", editorialReview: "2026-12-01", reviewBy: "2027-01-01", freshnessRisk: "low", ...change } }));
      return verdict().issues.map(issue => issue.message);
    };
    write(reviewsPath, JSON.stringify(without)); verdict();
    git(dir, "checkout", "-q", "main"); git(dir, "merge", "-q", "--ff-only", "change"); git(dir, "checkout", "-q", "change");
    expect(add({})).toEqual([]);
    expect(add({ digest: "0".repeat(64) })).toContain("A new or edited review record must name its people");
    // Main has the record by now, and this branch is older: other dates would replace the real ones.
    git(dir, "checkout", "-q", "main"); write(reviewsPath, JSON.stringify(reviews)); git(dir, "commit", "-qam", "record"); git(dir, "checkout", "-q", "change");
    expect(add({ technicalReview: "2020-01-01", editorialReview: "2020-01-01", reviewBy: "2020-06-01" })).toEqual(["A new or edited review record must name its people"]);
  });
  it("points at changes of who may accept", () => {
    const { write, verdict } = repository();
    write("packages/content-pipeline/maintainers.json", "[]");
    expect(verdict()).toMatchObject({ issues: [], notices: [expect.stringMatching(/Only the owner/)] });
  });
  it("compares with the content repository when it is given", () => {
    const source = scratch();
    git(source, "init", "-q", "-b", "main");
    const files = newText();
    for (const [file, data] of files) { mkdirSync(dirname(join(source, "content", file)), { recursive: true }); writeFileSync(join(source, "content", file), data); }
    git(source, "add", "-A"); git(source, "commit", "-qm", "accepted");
    const { dir, write, publish, verdict } = repository();
    publish(files, people);
    expect(verdict().issues).toEqual([]);
    expect(() => checkChange(dir, "main", "change", source)).toThrow(); // an invented revision
    const pin = JSON.parse(readFileSync(join(dir, pinPath), "utf8"));
    pin.sourceRevision = git(source, "rev-parse", "HEAD");
    write(pinPath, JSON.stringify(pin));
    verdict();
    expect(checkChange(dir, "main", "change", source).issues).toEqual([]);
    writeFileSync(join(source, "content", step), "Khác"); git(source, "commit", "-qam", "later");
    pin.sourceRevision = git(source, "rev-parse", "HEAD");
    write(pinPath, JSON.stringify(pin));
    verdict();
    expect(checkChange(dir, "main", "change", source).issues.map(issue => issue.message)).toEqual([expect.stringMatching(/differs from the source revision/)]);
  });
  it("refuses a link in place of a file, and never runs what it reads", () => {
    const repo = repository();
    rmSync(join(repo.dir, "content-release", step));
    symlinkSync("/etc/hostname", join(repo.dir, "content-release", step));
    expect(() => repo.verdict()).toThrow(/Not a regular file/);
  });
});

describe("import", () => {
  it("takes only commits of the main branch and lets an inspection refuse them", () => {
    const source = scratch();
    git(source, "init", "-q", "-b", "main");
    writeFileSync(join(source, "a"), "1");
    git(source, "add", "."); git(source, "commit", "-qm", "accepted");
    const accepted = git(source, "rev-parse", "HEAD");
    git(source, "checkout", "-qb", "proposal");
    git(source, "commit", "-q", "--allow-empty", "-m", "not reviewed");
    expect(() => assertAccepted(source, accepted)).not.toThrow();
    expect(() => assertAccepted(source, git(source, "rev-parse", "HEAD"))).toThrow(/not accepted/);
    expect(() => assertAccepted(source, "main")).toThrow(/exact reviewed commit/);
    // A step inside a merged proposal was never the state of main.
    git(source, "commit", "-q", "--allow-empty", "-m", "fixed");
    git(source, "checkout", "-q", "main"); git(source, "merge", "-q", "--no-ff", "--no-edit", "proposal");
    expect(() => assertAccepted(source, git(source, "rev-parse", "HEAD"))).not.toThrow();
    expect(() => assertAccepted(source, git(source, "rev-parse", "proposal~1"))).toThrow(/not accepted/);
    git(source, "checkout", "-q", "proposal");
    git(source, "branch", "-D", "main");
    expect(() => assertAccepted(source, accepted)).toThrow(/no main branch/);
  });
});

describe("author workspace", () => {
  it("gives an author everything needed, and its result can be imported", () => {
    const workspace = join(scratch(), "workspace");
    const create = () => spawnSync(process.execPath, [join(root, "scripts/content/workspace.mjs"), workspace], { encoding: "utf8" });
    expect(create().status).toBe(0);
    expect(create().stderr).toMatch(/not empty/);
    for (const path of ["README.md", "AGENTS.md", "CONTRIBUTING.md"]) expect(existsSync(join(workspace, path)), path).toBe(true);
    // Only the four packages it declares, as a real install would give.
    const { dependencies } = JSON.parse(readFileSync(join(workspace, "package.json"), "utf8"));
    for (const name of Object.keys(dependencies)) {
      const from = name === "ajv" ? "packages/contracts/package.json" : "packages/content-pipeline/package.json";
      let directory = dirname(createRequire(join(root, from)).resolve(name));
      while (!existsSync(join(directory, "package.json")) || JSON.parse(readFileSync(join(directory, "package.json"), "utf8")).name !== name) directory = dirname(directory);
      expect(JSON.parse(readFileSync(join(directory, "package.json"), "utf8")).version).toBe(dependencies[name]);
      mkdirSync(join(workspace, "node_modules"), { recursive: true });
      symlinkSync(directory, join(workspace, "node_modules", name), "junction");
    }
    const run = (...args: string[]) => {
      const result = spawnSync(process.execPath, ["validator/cli.ts", ...args], { cwd: workspace, encoding: "utf8" });
      return { status: result.status, text: result.stdout + result.stderr };
    };
    expect(run("lint")).toMatchObject({ status: 0 });
    expect(run("new", "new-draft", "development", "Bản nháp mới").text).toMatch(/Choose a topic of development.*debugging/);
    expect(run("new", "new-draft", "development", "Bản nháp mới", "--topic=debugging").status).toBe(0);
    const problems = run("lint");
    expect(problems.status).toBe(1);
    expect(problems.text).toMatch(/new-draft: \[placeholder\][\s\S]*Cách sửa:/);
    expect(problems.text).not.toMatch(/\[(?:graph|mdx|taxonomy)\]/);
    expect(run("outline", "new-draft").text).toMatch(/nếu TODO: trường hợp A, tới/);
    expect(run("compare", `--base=${releaseRoot}`)).toMatchObject({ status: 0, text: expect.stringMatching(/Added: new-draft/) });

    git(workspace, "init", "-q", "-b", "main");
    writeFileSync(join(workspace, ".git/info/exclude"), "node_modules\n");
    // Documents that link to each other must do so in the new place too.
    for (const path of git(workspace, "ls-files", "--others", "*.md").split("\n").filter(path => !path.startsWith("node_modules"))) {
      for (const [, link = ""] of readFileSync(join(workspace, path), "utf8").matchAll(/\]\(((?!https?:|\.\.\/blob)[^)#]+)[^)]*\)/g)) {
        if (!link.startsWith("/")) expect(existsSync(join(workspace, dirname(path), link)), `${path}: ${link}`).toBe(true);
      }
    }

    // Same text, same verdict on the site's side; the unfinished draft is refused there.
    git(workspace, "add", "."); git(workspace, "commit", "-qm", "draft");
    const platform = scratch();
    for (const path of ["packages/contracts/src/workflow.v1.schema.json", "packages/search/src/taxonomy.json", "packages/content-pipeline/release.json"]) {
      mkdirSync(dirname(join(platform, path)), { recursive: true });
      cpSync(join(root, path), join(platform, path));
    }
    // Nothing may be published while decisions of the owner are open.
    const readiness = spawnSync(process.execPath, [join(root, "scripts/content/readiness.mjs"), workspace], { encoding: "utf8" });
    expect(readiness.status).toBe(1);
    expect(readiness.stdout).toMatch(/NOT READY[\s\S]*approval to make the repository public[\s\S]*personal email/);
    const revision = git(workspace, "rev-parse", "HEAD");
    const refuse = (candidate: string) => { throw new Error(`refused ${loadDraft(candidate).workflows.length}`); };
    expect(() => importReviewedContent(platform, workspace, revision, refuse)).toThrow(/^refused \d+$/);
    expect(existsSync(join(platform, "content-release"))).toBe(false);
  });
});

// ADR-020: a change here needs the owner, and then this test changes with it.
it("records exactly the decisions of the owner, and leaves the open ones open", () => {
  const decisions = JSON.parse(readFileSync(join(root, "packages/content-pipeline/publication.json"), "utf8"));
  expect(decisions).toEqual({
    contentLicense: "CC BY-SA 4.0",
    codeLicense: "MIT-0 for samples and prompts, MIT for the author tools",
    platformLicense: "all rights reserved",
    contributionTerms: "license of the repository, with DCO 1.1 sign-off",
    authorshipConfirmed: expect.stringMatching(/^approved 2026-12-28: /),
    conductContact: null,
    visibilityApproved: null
  });
  // The records that need no names are closed: they are exactly those from before Phase 17.
  expect(createHash("sha256").update(readFileSync(join(root, "packages/content-pipeline/founding-reviews.json"))).digest("hex")).toBe("21c3472caadf9bb28f24fb42f85aafaa98f8f19aa1e7818e01d54825e290741b");
  // License texts are quoted, never edited. These are the published ones, with the name of the holder.
  // The two LICENSE files are the grant: any change of their words is a decision of the owner.
  const texts = {
    "LICENSES/CC-BY-SA-4.0.txt": "28a9529c7d0bb4dc51f4bf5c116a3d16ef247a052f7591466768ddf563fd1cf5",
    "LICENSES/MIT-0.txt": "5ebebe8db5fb506025c1bc8da58b8896b1592e0327626aadb163488fc8b4c906",
    "LICENSES/MIT.txt": "8873f8a896d7212e9ab6c8592d835aa9744492c0c5fc3481f0f733c3fb930ff9",
    LICENSE: "07f90e5b04cbac5d23a82e73c21f6a4fef48a80aa0d79421f8368bcf4fb6a43e",
    "companion/LICENSE": "08ac21a10fc91527398350bf72716024853c9dc64995105b710e5694b5e46791",
    "companion/DCO": "f7ac75b443f4ca16b503241344b41aeff9503b0c30bedc2b119551d83cb0fa90"
  };
  for (const [path, digest] of Object.entries(texts)) expect(createHash("sha256").update(readFileSync(join(root, path))).digest("hex"), path).toBe(digest);
  const license = readFileSync(join(root, "LICENSE"), "utf8");
  expect(license).toContain("ALL RIGHTS RESERVED");
  // What the tools share with the content repository is what the grant names.
  const shared = [...readFileSync(join(root, "scripts/content/mirrors.mjs"), "utf8").matchAll(/local: "([^"]+)"/g)].map(match => basename(match[1] ?? ""));
  expect(shared.length).toBeGreaterThan(5);
  for (const file of [...shared, "authoring.ts", "compare.ts", "editorial.ts", "hints.ts", "scaffold.ts", "text-safety.ts"]) expect(license, file).toContain(file);
  // Passages of others stay out until they are corrected (docs/community/IP_AUDIT.md).
  for (const path of ["LICENSE", "companion/LICENSE"]) for (const id of ["lcp-improvement", "service-slo-alerts", "pii-redaction-filter"]) expect(readFileSync(join(root, path), "utf8"), path).toContain(id);
  for (const path of ["package.json", "companion/package.json"]) expect(JSON.parse(readFileSync(join(root, path), "utf8"))).toMatchObject({ private: true });
});

describe("help for authors", () => {
  const sources = ["editorial", "compare", "reviews", "gate", "authoring"].map(name => readFileSync(join(root, `packages/content-pipeline/src/${name}.ts`), "utf8")).join("\n");
  const rules = new Set([...sources.matchAll(/(?:rule: |at\(|report\((?:\w+, )?|check\(.*?, |push\(\[)"([a-z]+(?:-[a-z]+)*)"/g)].map(match => match[1] ?? ""));
  it("explains every rule in the messages and in the guide", () => {
    expect(rules.size).toBeGreaterThan(25);
    const guide = readFileSync(join(root, "docs/community/WORKFLOW_AUTHORING.md"), "utf8");
    for (const rule of rules) {
      expect(HINTS, rule).toHaveProperty(rule);
      if (rule !== "review" && rule !== "gate") expect(guide, rule).toContain(`\`${rule}\``);
    }
  });
  it("lists the allowed codes when one is unknown", () => {
    expect(describeIssues([{ workflow: "discovery.json", rule: "taxonomy", message: "Discovery metadata: unknown registry reference a difficulty" }])).toMatch(/Allowed: beginner, intermediate, advanced/);
    expect(describeIssues([{ workflow: "discovery.json", rule: "taxonomy", message: "Discovery metadata: unknown registry reference a topic" }])).toMatch(/Allowed: ai: .*; development: .*debugging/);
  });
});
