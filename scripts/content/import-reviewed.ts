import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRelease } from "../../packages/content-pipeline/src/index.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const source = resolve(process.argv[2] ?? "../watlas-workflows");
const revision = process.argv[3];
if (!revision || !/^[a-f0-9]{40}$/.test(revision)) throw new Error("Specify an exact reviewed commit SHA");
const git = (args: string[]) => execFileSync("git", ["--no-replace-objects", "-C", source, ...args], { maxBuffer: 10_000_000 });
if (git(["rev-parse", `${revision}^{commit}`]).toString().trim() !== revision) throw new Error("Invalid source revision");
for (const [peer, local] of [
  ["schemas/workflow.v1.schema.json","packages/contracts/src/workflow.v1.schema.json"],
  ["schemas/taxonomy.vi.json","packages/search/src/taxonomy.json"],
]) {
  if (!git(["show", `${revision}:${peer}`]).equals(readFileSync(join(root,local)))) {
    throw new Error(`Reviewed contract differs: ${peer}`);
  }
}
const lines = git(["ls-tree", "-r", "-z", revision, "--", "content/"]).toString("utf8").split("\0").filter(Boolean);
if (!lines.length || lines.length > 1000) throw new Error("Invalid source content size");
const temp = mkdtempSync(join(root, ".reviewed-content-"));
const files: Record<string,string> = Object.create(null);
let bytes = 0;
try {
  for (const line of lines) {
    const match = /^100644 blob ([a-f0-9]{40})\tcontent\/(discovery\.json|[a-z][a-z0-9-]{0,63}\/(?:workflow\.json|vi\/[a-z][a-z0-9-]{0,63}\.mdx))$/.exec(line);
    if (!match) throw new Error("Unexpected source path or mode");
    const [, object, path] = match;
    if (!object || !path || Object.hasOwn(files,path)) throw new Error("Invalid duplicate path");
    const data = git(["cat-file", "blob", object]);
    bytes += data.length;
    if (bytes > 8_000_000 || data.length > (path.endsWith(".json") ? 256000 : 50000)) throw new Error("Content limits exceeded");
    files[path] = createHash("sha256").update(data).digest("hex");
    const location = join(temp,path);
    mkdirSync(dirname(location), {recursive: true});
    writeFileSync(location,data,{flag:"wx"});
  }
  const pin = {sourceRevision: revision, files};
  const checked = loadRelease(temp,pin);
  const target = join(root,"content-release");
  const previous = join(root,".reviewed-content-backup");
  if (existsSync(previous)) throw new Error("Resolve previous import backup first");
  const manifest = join(root,"packages/content-pipeline/release.json");
  const pinTemp = join(root,`.reviewed-pin-${process.pid}.json`);
  writeFileSync(pinTemp,`${JSON.stringify(pin,null,2)}\n`,{flag:"wx"});
  if (existsSync(target)) renameSync(target,previous);
  try {
    renameSync(temp,target);
    renameSync(pinTemp,manifest);
  } catch (error) {
    if (existsSync(target)) rmSync(target,{recursive:true,force:true});
    if (existsSync(previous)) renameSync(previous,target);
    if (existsSync(pinTemp)) rmSync(pinTemp);
    throw error;
  }
  if (existsSync(pinTemp)) rmSync(pinTemp);
  if (existsSync(previous)) rmSync(previous,{recursive:true,force:true});
  console.log(`Imported ${checked.workflows.length} workflows from ${revision}`);
} finally {
  if (existsSync(temp)) rmSync(temp,{recursive:true,force:true});
}
