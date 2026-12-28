import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { duplicateKeys, lintContent, loadDraft, parseDraft } from "../src/editorial";
import { releaseRoot } from "../src/index";
import { checkReviews, contentDigest, dueReviews, PAGES, type Reviews } from "../src/reviews";
import { scaffoldWorkflow } from "../src/scaffold";
import { parseStep } from "../src/text-safety";
import reviews from "../reviews.json" with { type: "json" };
import { sourceFiles, sourceReviews, writeFiles } from "./support/source";

// Many cases read the whole corpus while other suites run. Speed limits are measured where they matter.
vi.setConfig({ testTimeout: 30_000 });
const recorded: Reviews = sourceReviews;
const temporary: string[] = [];
afterEach(() => { for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function copy() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "watlas-editorial-"));
  temporary.push(dir);
  writeFiles(dir, sourceFiles);
  const edit = (file: string, change: (source: string) => string) => writeFileSync(join(dir, file), change(readFileSync(join(dir, file), "utf8")));
  const lint = () => lintContent(loadDraft(dir), recorded);
  return { dir, edit, lint };
}
const sample = "safe-refactoring";
const step = `${sample}/vi/scope.mdx`;
const ruleOf = (issues: { workflow: string; rule: string }[], id = sample) => issues.filter(issue => issue.workflow === id).map(issue => issue.rule);

describe("published content", () => {
  const draft = loadDraft(releaseRoot);
  it("meets the editorial standard", () => expect(lintContent(draft, reviews as Reviews)).toEqual([]));
  it("has a recorded review of exactly its current content", () =>
    expect(checkReviews(draft.files, draft.workflows.map(entry => entry.definition.id), reviews as Reviews)).toEqual([]));
  it("grants exceptions only to workflows published before the standard", () =>
    expect(Object.keys(recorded).filter(id => recorded[id]?.exceptions)).toEqual(["ai-assisted-development", "technical-blog"]));
});

describe("editorial checks", () => {
  it.each<[string, string, (source: string) => string]>([
    ["placeholder", step, source => `${source}\nTODO viết tiếp\n`],
    ["placeholder", step, source => `${source}\nDòng một\\\nTODO viết tiếp\n`],
    ["placeholder", `${sample}/workflow.json`, source => source.replace(/("aliases": \[\s*)"/, '$1"TODO ')],
    ["placeholder", step, source => `${source}\n- Commit\n- TODO viết tiếp\n`],
    ["placeholder", step, source => `${source}\n<Tip>\n\nMục tiêu\n\nTODO viết tiếp\n\n</Tip>\n`],
    ["placeholder", step, source => `${source}\n<Tip title="TODO">\n\nMục tiêu\n\n</Tip>\n`],
    ["sample-data", step, source => `${source}\n\`\`\`text\nGửi tới an.nguyen@congty.vn\n\`\`\`\n`],
    ["sample-data", step, source => `${source}\n[thư](https://example.com/?to=an@example.com.vn)\n`],
    ["link", step, source => `${source}\n[xem](/vi/workflows/missing/)\n`],
    ["link", step, source => `${source}\n[xem](http://example.org/)\n`],
    ["mdx", step, source => `${source}\n<script>alert(1)</script>\n`],
    ["expected-output", step, source => source.replace(/<\/?ExpectedOutput>/g, "")],
    ["substance", step, () => "Quá ngắn.\n\n<ExpectedOutput>\n\nx\n\n</ExpectedOutput>\n"],
    ["heading", step, source => `# Tiêu đề trang\n\n${source}`],
    ["code-language", step, source => `${source}\n\`\`\`\nmã\n\`\`\`\n`],
    ["references", step, source => `${source}\n## Tham khảo\n\nKhông có liên kết.\n`],
    ["graph", `${sample}/workflow.json`, source => source.replace('"target": "end"', '"target": "missing"')],
    ["graph", `${sample}/workflow.json`, source => source.replace('"id": "safe-refactoring"', '"id": "other"')],
    ["duration", `${sample}/workflow.json`, source => source.replace(/"estimatedMinutes": \d+/, '"estimatedMinutes": 500')],
    ["duplicate-title", `${sample}/workflow.json`, source => source.replace(/"title": "[^"]+"/, '"title": "review mã nguồn với AI"')],
  ])("reports %s in %s", (rule, file, change) => {
    const { edit, lint } = copy();
    edit(file, change);
    expect(ruleOf(lint())).toContain(rule);
  });

  it.each(["prerequisites", "outputs", "paragraphs"])("reports a placeholder in %s of discovery.json", field => {
    const { edit, lint } = copy();
    edit("discovery.json", source => source.replace(new RegExp(`("${field}": \\[\\s*)"`), '$1"TODO: viết sau '));
    expect(lint().map(issue => issue.rule)).toEqual(["placeholder"]);
  });

  it("accepts invented addresses, package versions and Git remotes", () => {
    const { edit, lint } = copy();
    edit(step, source => `${source}\n\`\`\`text\nan@example.com an@mail.example csv-parse@4.16.3 git@github.com:example/app.git\n\`\`\`\n`);
    expect(lint()).toEqual([]);
  });

  it("names the workflow whose metadata is missing or left over", () => {
    const { dir, lint } = copy();
    rmSync(join(dir, sample), { recursive: true });
    expect(lint().map(issue => issue.message)).toEqual([`Entry in "workflows" without a directory: ${sample}`]);
  });

  it("does not treat code as placeholder text", () => {
    const { edit, lint } = copy();
    edit(step, source => `${source}\n\`\`\`text\nTODO trong mã mẫu\n\`\`\`\n`);
    expect(lint()).toEqual([]);
  });

  it("reports missing and orphan step files, copied text and unlisted workflows", () => {
    const { dir, edit, lint } = copy();
    const definition = JSON.parse(readFileSync(join(dir, `${sample}/workflow.json`), "utf8"));
    cpSync(join(dir, sample), join(dir, "copied-workflow"), { recursive: true });
    writeFileSync(join(dir, "copied-workflow/workflow.json"), JSON.stringify({ ...definition, id: "copied-workflow", title: "Bản sao" }));
    edit("discovery.json", source => {
      const data = JSON.parse(source);
      data.workflows["copied-workflow"] = data.workflows[sample];
      return JSON.stringify(data);
    });
    writeFileSync(join(dir, `${sample}/vi/orphan.mdx`), "Thừa");
    rmSync(join(dir, "rag-design/vi/evaluate.mdx"));
    const issues = lint();
    expect(ruleOf(issues)).toContain("mdx");
    expect(ruleOf(issues, "rag-design")).toContain("mdx");
    expect(ruleOf(issues, "copied-workflow")).toContain("collection");
    expect(issues.map(issue => issue.rule)).toContain("duplicate-text");
  });

  it("reports unknown taxonomy and duplicate IDs that JSON.parse would hide", () => {
    const first = copy();
    first.edit("discovery.json", source => source.replace('"topic": "refactoring"', '"topic": "unknown"'));
    expect(ruleOf(first.lint(), "discovery.json")).toEqual(["taxonomy"]);
    const second = copy();
    second.edit("discovery.json", source => source.replace('"workflows": {', `"workflows": {"${sample}": {},`));
    expect(second.lint().map(issue => issue.message)).toContain(`Duplicate JSON keys: ${sample}`);
    expect(duplicateKeys('{"a":{"b":"a","c":["a","a"]},"b":1}')).toEqual([]);
    expect(duplicateKeys('{"a":1,"x":{"a":1,"\\u0061":2}}')).toEqual(["a"]);
    // An unterminated string used to take seconds.
    const started = performance.now();
    expect(() => duplicateKeys(`"${'\\"'.repeat(100_000)}`)).toThrow();
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("ignores exceptions for rules that protect readers", () => {
    const { dir, edit } = copy();
    edit(step, source => `${source}\nTODO\n`);
    const review = recorded[sample];
    if (!review) throw new Error("Missing review");
    expect(ruleOf(lintContent(loadDraft(dir), { ...recorded, [sample]: { ...review, exceptions: ["placeholder"] } }))).toContain("placeholder");
  });
});

describe("review records", () => {
  const { files, workflows } = parseDraft(new Map(sourceFiles));
  const ids = workflows.map(entry => entry.definition.id);
  it("invalidates a review when a step, the graph or the metadata changes", () => {
    const base = contentDigest(files, sample);
    expect(contentDigest(new Map(files).set(step, "khác"), sample)).not.toBe(base);
    const metadata = JSON.parse(files.get("discovery.json") ?? "");
    metadata.workflows[sample].difficulty = "beginner";
    const changed = new Map(files).set("discovery.json", JSON.stringify(metadata));
    expect(contentDigest(changed, sample)).not.toBe(base);
    expect(contentDigest(changed, "rag-design")).toBe(contentDigest(files, "rag-design"));
    expect(checkReviews(changed, ids, recorded).map(issue => issue.workflow)).toEqual([sample]);
  });
  it("rejects missing, unknown and malformed reviews", () => {
    const { [sample]: review, ...others } = recorded;
    if (!review) throw new Error("Missing review");
    expect(checkReviews(files, ids, others)).toHaveLength(1);
    expect(checkReviews(files, ids, { ...recorded, unknown: review })).toHaveLength(1);
    for (const change of [{ reviewBy: "2999-12-31" }, { technicalReview: "2026-02-31" }, { reviewBy: review.technicalReview }, { editorialReview: review.reviewBy }, { batch: "" }, { exceptions: ["link"] }]) {
      expect(checkReviews(files, ids, { ...recorded, [sample]: { ...review, ...change } }), JSON.stringify(change)).toHaveLength(1);
    }
  });
  it("covers collections and guides, which no workflow review does", () => {
    const data = JSON.parse(files.get(PAGES) ?? "");
    data.collections[0].summary += " Thêm một câu.";
    expect(checkReviews(new Map(files).set(PAGES, JSON.stringify(data)), ids, recorded).map(issue => issue.workflow)).toEqual([PAGES]);
  });
  it("wants three different people and a maintainer for every new review", () => {
    const changed = new Map(files).set(step, "khác");
    const review = { ...recorded[sample], digest: contentDigest(changed, sample), people: undefined } as Reviews[string];
    const people = { author: "writer", technical: "ai:reviewer", editorial: "editor", accepted: "devet-git", proposal: "#12" };
    const check = (change: object | undefined) => checkReviews(changed, ids, { ...recorded, [sample]: { ...review, ...(change && { people: { ...people, ...change } }) } }).map(issue => issue.message);
    expect(check({})).toEqual([]);
    expect(check({ proposal: "devetai/watlas-workflows#7", accepted: "Devet-Git" })).toEqual([]);
    expect(check(undefined)).toEqual([expect.stringMatching(/Record who wrote/)]);
    for (const [change, error] of [[{ technical: "Writer" }, /three different/], [{ editorial: "ai:reviewer" }, /three different/], [{ author: "ai:reviewer2" }, /author must be/],
      [{ accepted: "writer" }, /listed maintainer/], [{ accepted: "ai:x" }, /listed maintainer/], [{ proposal: "miệng" }, /proposal/], [{ technical: "a@b.vn" }, /GitHub account/]] as const) {
      expect(check(change), JSON.stringify(change)).toEqual([expect.stringMatching(error)]);
    }
  });
  it("lists due reviews, oldest first", () => {
    const review = { batch: "b", digest: "", technicalReview: "2026-01-01", editorialReview: "2026-01-01", freshnessRisk: "low" as const };
    const due = { a: { ...review, reviewBy: "2026-06-02" }, b: { ...review, reviewBy: "2026-06-01" }, c: { ...review, reviewBy: "2026-06-03" } };
    expect(dueReviews(due, "2026-06-02")).toEqual(["b (2026-06-01)", "a (2026-06-02)"]);
  });
});

it("scaffolds a valid graph that cannot pass the checks until it is written", () => {
  const { dir, lint } = copy();
  for (const [name, data] of scaffoldWorkflow("new-draft", "development", "Bản nháp mới")) {
    mkdirSync(dirname(join(dir, "new-draft", name)), { recursive: true });
    writeFileSync(join(dir, "new-draft", name), data);
  }
  const rules = ruleOf(lint(), "new-draft");
  expect(rules).toContain("placeholder");
  expect(rules).not.toContain("graph");
  expect(rules).not.toContain("mdx");
  expect(() => scaffoldWorkflow("Bad ID", "development", "x")).toThrow(/Schema/);
  expect(() => scaffoldWorkflow("ok", "unknown", "x")).toThrow(/Schema/);
});

it.each([["lint", "--content", "drafts"], ["lint", "--contents=drafts"], ["lint", "--content="], ["due", "2026-01-01"], ["due", "--date=01/03/2027"]])(
  "the command line rejects %s %s instead of checking the published content", (...args) => {
    const script = join(releaseRoot, "../scripts/content/author.ts");
    const result = spawnSync(process.execPath, ["--import", "tsx", script, ...args], { encoding: "utf8", cwd: join(releaseRoot, "..") });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/^(?:Unknown or empty option|Unexpected argument|--date must be YYYY-MM-DD).*\n$/);
  });

describe("what a beginner gets wrong", () => {
  const graph = `${sample}/workflow.json`;
  const text = (file: string, change: (source: string) => string) => {
    const { edit, lint } = copy();
    edit(file, change);
    return lint();
  };
  it.each([["| Tệp | Nhãn |\n| --- | --- |\n| `a` | giữ |", "table"], ["Tệp | Nhãn\n--- | ---\na | b", "table"], ["Tệp | Nhãn\n- | -\na | b", "table"], ["| Tệp |\n| ---\n| b", "table"], ["Bỏ ~~cũ~~ mới", "strikethrough"], ["- [ ] việc", "task list"]])(
    "names syntax that would reach the reader as raw characters: %s", (source, name) => {
      expect(() => parseStep(`Mở đầu\n\n${source}\n`)).toThrow(`Unsupported syntax ${name}`);
    });
  it("leaves the same characters alone in code", () => {
    expect(() => parseStep(`\`~~a~~ | b\` và \\~\\~x\\~\\~\n\n- \\[ ] việc\n\n\\| --- \\| --- \\|\n\n\`\`\`text\n| a | b |\n| --- | --- |\n\`\`\`\n`)).not.toThrow();
  });
  it("knows where a code block in a list starts and ends", () => {
    const block = "- ```text\n  | a | b |\n  | --- | --- |\n  ```json\n  ```\n";
    expect(() => parseStep(block)).not.toThrow();
    expect(() => parseStep(`${block}\n| a | b |\n| --- | --- |\n`)).toThrow(/table \(line 8\)/);
    expect(() => parseStep("```a``` x\n\n| a |\n| --- |\n")).toThrow(/table/);
  });
  it("refuses invisible and blank characters that can carry text", () => {
    for (const hidden of ["\u{E0101}", "\uFE0F", "\u3164", "\u115F", "\u2800", "\u200B"]) {
      expect(() => parseStep(`Chữ${hidden}\n`), JSON.stringify(hidden)).toThrow(/Hidden character/);
    }
  });
  it("names the node of a broken path, and does not blame discovery.json", () => {
    const change = (edit: (workflow: { edges: { source: string; target: string }[]; nodes: { id: string }[] }) => void) => text(graph, source => { const data = JSON.parse(source); edit(data); return JSON.stringify(data); });
    const missing = change(workflow => { workflow.edges.splice(1, 1); });
    expect(missing).toHaveLength(1);
    expect(missing[0]?.message).toMatch(/Look at [a-z-]+: (?:has 0 outgoing edges|option "[a-z-]+" has 0 edges)/);
    expect(change(workflow => { const [first] = workflow.nodes; if (first) workflow.nodes.push(first); })[0]?.message).toMatch(/is used twice/);
    expect(text(graph, source => source.replace(",", ""))).toHaveLength(1);
  });
  it("gives the line of an MDX error", () => {
    expect(text(step, old => `${old}\n\nCần <10 GB\n`)[0]?.message).toMatch(/line \d+, column \d+/);
  });
  it("checks the metadata for real addresses too", () => {
    expect(text("discovery.json", source => { const data = JSON.parse(source); data.workflows[sample].outputs[0] = "Gửi cho a.b@congty.vn"; data.guides[0].summary += " a@gmail.com"; return JSON.stringify(data); }).map(issue => issue.rule)).toEqual(["sample-data", "sample-data"]);
  });
});
