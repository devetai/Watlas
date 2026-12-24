import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { importReviewedContent } from "../../packages/content-pipeline/src/import-reviewed.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const source = resolve(process.argv[2] ?? "../watlas-workflows");
const revision = process.argv[3] ?? "";
const count = importReviewedContent(root, source, revision);
console.log(`Imported ${count} workflows from ${revision}`);
