// Writes a complete content repository into a new directory: the published content, the
// validator, the author commands and the contributor documents. Authors work there today;
// after the owner approves publication, the same files are the public repository.
// It creates no remote and publishes nothing. Usage: pnpm content:workspace <new directory>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { mirrors, toPeer } from "./mirrors.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
/** Documents that both repositories carry, at the same path. */
const documents = ["CODE_OF_CONDUCT.md", "LICENSES/CC-BY-SA-4.0.txt", "LICENSES/MIT-0.txt", "LICENSES/MIT.txt", "docs/community/WORKFLOW_AUTHORING.md", "docs/community/CONTRIBUTION_PIPELINE.md",
  "docs/community/REVIEW_CHECKLIST.md", "docs/community/GOVERNANCE.md", "docs/content/EDITORIAL_HANDBOOK.md", "docs/content/TRANSLATION_GUIDE.md"];

export function writeWorkspace(target) {
  if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} is not empty`);
  if (`${resolve(target)}${sep}`.startsWith(root)) throw new Error("Choose a directory outside this repository");
  const write = (path, data) => { mkdirSync(dirname(join(target, path)), { recursive: true }); writeFileSync(join(target, path), data); };
  cpSync(join(root, "companion"), target, { recursive: true, filter: source => !source.includes(`${sep}node_modules`) });
  cpSync(join(root, "content-release"), join(target, "content"), { recursive: true });
  for (const { peer, local, substitutions } of mirrors) write(peer, toPeer(readFileSync(join(root, local), "utf8"), substitutions));
  for (const path of [...documents, ".node-version", ".gitattributes"]) write(path, readFileSync(join(root, path)));
  // Exceptions of workflows that are older than the standard. The review records stay here.
  const reviews = JSON.parse(readFileSync(join(root, "packages/content-pipeline/reviews.json"), "utf8"));
  const exceptions = Object.fromEntries(Object.entries(reviews).flatMap(([id, { exceptions }]) => exceptions ? [[id, { exceptions }]] : []));
  write("validator/exceptions.json", `${JSON.stringify(exceptions, null, 2)}\n`);
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  try {
    if (!target || target.startsWith("-") || process.argv.length > 3) throw new Error("Usage: pnpm content:workspace <new directory>");
    writeWorkspace(resolve(target));
    console.log(`Workspace ready in ${resolve(target)}\nNext:\n  cd ${resolve(target)}\n  pnpm install --frozen-lockfile\n  pnpm content:lint`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
