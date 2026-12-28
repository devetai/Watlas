import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readFiles } from "../../src/editorial";
import { releaseRoot } from "../../src/index";
import type { Reviews } from "../../src/reviews";

// Rules for the Vietnamese source are tested without the published translations: every edit of a translated
// workflow would also close its translation, which translation.test.ts covers.
export const sourceFiles = new Map([...readFiles(releaseRoot)].filter(([file]) => !/^[^/]+\/en\/|^discovery\.en\.json$/.test(file)));
export const sourceReviews = Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(releaseRoot, "../packages/content-pipeline/reviews.json"), "utf8")) as Reviews).filter(([id]) => !id.includes("@")));
export function writeFiles(dir: string, files: ReadonlyMap<string, string>) {
  for (const [file, data] of files) { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), data); }
}
