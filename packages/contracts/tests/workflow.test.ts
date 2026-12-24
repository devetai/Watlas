import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateWorkflow } from "../src/index.ts";

function fixture(id = "ai-assisted-development") {
  const path = new URL(`../../../experiments/phase-0/fixtures/${id}/workflow.json`, import.meta.url);
  return JSON.parse(readFileSync(path, "utf8"));
}

describe("workflow v1", () => {
  it.each(["ai-assisted-development", "technical-blog"])("accepts %s without mutation", id => {
    const raw = fixture(id);
    expect(validateWorkflow(raw)).toEqual(fixture(id));
  });

  it.each([
    { schemaVersion: 2 }, { progressVersion: 0 }, { version: "01.2.3" },
    { id: "constructor" }, { id: "__proto__" }, { domain: "other" },
    { title: "   " }, { aliases: ["a", "a"] }, { extra: 0 }, { nodes: Array(101).fill(null) },
  ])("rejects malformed metadata or graph bounds %#", patch => {
    expect(() => validateWorkflow({ ...fixture(), ...patch })).toThrow(/Schema/);
  });

  it.each([
    { contentFile: "../step.mdx" }, { contentFile: "step.js" },
    { options: [] }, { script: "x" }, { label: "" },
  ])("rejects invalid action fields %#", patch => {
    const raw = fixture();
    Object.assign(raw.nodes[1], patch);
    expect(() => validateWorkflow(raw)).toThrow(/Schema/);
  });

  it("rejects a step without localized content", () => {
    const raw = fixture();
    delete raw.nodes[2].contentFile;
    expect(() => validateWorkflow(raw)).toThrow(/Schema/);
  });

  it("requires distinct IDs in every scope", () => {
    for (const list of ["nodes", "edges", "checklist", "options"]) {
      const raw = fixture();
      const items = raw[list] ?? raw.nodes.find((node: Record<string, unknown>) => node[list])[list];
      items[1].id = items[0].id;
      expect(() => validateWorkflow(raw)).toThrow(/Duplicate/);
    }
  });

  it("requires one branch per option with distinct targets", () => {
    const raw = fixture();
    raw.edges[3].option = "simple";
    expect(() => validateWorkflow(raw)).toThrow(/option/);
    raw.edges[3].option = "complex";
    raw.edges[3].target = raw.edges[2].target;
    expect(() => validateWorkflow(raw)).toThrow(/decision target/);
  });

  it("rejects unknown references, incoming entry edges, cycles and unreachable nodes", () => {
    const raw = fixture();
    raw.edges[6].target = "missing";
    expect(() => validateWorkflow(raw)).toThrow(/Unknown node/);
    raw.edges[6].target = "start";
    expect(() => validateWorkflow(raw)).toThrow(/incoming/);
    raw.edges[6].target = "complexity";
    expect(() => validateWorkflow(raw)).toThrow(/Cycle/);
    raw.edges[6].target = "end";
    raw.nodes.push({ id: "orphan", type: "end", label: "Orphan" });
    expect(() => validateWorkflow(raw)).toThrow(/Unreachable/);
  });

  it("enforces one unconditional successor except for decisions and ends", () => {
    const raw = fixture();
    raw.edges.push({ id: "extra", source: "end", target: "review" });
    expect(() => validateWorkflow(raw)).toThrow(/End cannot/);
    raw.edges.pop();
    raw.edges[1].option = "invalid";
    expect(() => validateWorkflow(raw)).toThrow(/unconditional/);
  });
});
