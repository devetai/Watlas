// Validator files that the content repository shares with this one, byte for byte
// except for the import paths. `check-governance` compares them; the workspace
// command writes them. `later`: added in Phase 17, not yet in every copy.
const imports = [
  ['"@watlas/contracts"', '"./workflow.ts"'], ['"@watlas/search"', '"./discovery.ts"'],
  ...["authoring", "compare", "editorial", "hints", "limits", "restricted", "scaffold", "text-safety"].map(name => [`"./${name}"`, `"./${name}.ts"`])
];
const later = name => ({ peer: `validator/${name}.ts`, local: `packages/content-pipeline/src/${name}.ts`, substitutions: imports, later: true });

export const mirrors = [
  { peer: "schemas/taxonomy.vi.json", local: "packages/search/src/taxonomy.json", substitutions: [] },
  { peer: "schemas/workflow.v1.schema.json", local: "packages/contracts/src/workflow.v1.schema.json", substitutions: [] },
  { peer: "validator/workflow.ts", local: "packages/contracts/src/index.ts", substitutions: [['"./workflow.v1.schema.json"', '"../schemas/workflow.v1.schema.json"']] },
  { peer: "validator/restricted.ts", local: "packages/content-pipeline/src/restricted.ts", substitutions: [] },
  { peer: "validator/limits.ts", local: "packages/content-pipeline/src/limits.ts", substitutions: [] },
  { peer: "validator/discovery.ts", local: "packages/search/src/metadata.ts", substitutions: [['"@watlas/contracts"', '"./workflow.ts"'], ['"./taxonomy.json"', '"../schemas/taxonomy.vi.json"']] },
  ...["authoring", "compare", "editorial", "hints", "scaffold", "text-safety"].map(later)
];

/** What a content repository must have besides the mirrored files. */
export const peerFiles = ["README.md", "AGENTS.md", "CONTRIBUTING.md"];

/** The text of a platform file as the content repository holds it. */
export const toPeer = (source, substitutions) => substitutions.reduce((text, [from, to]) => text.replaceAll(from, to), source);
