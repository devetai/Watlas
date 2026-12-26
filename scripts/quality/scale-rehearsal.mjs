// Isolated synthetic lab only. Uses exact reviewed content as a representative
// template, never modifies the production snapshot/catalog or deploys results.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { loadRelease } from "../../packages/content-pipeline/src/index.ts";
import { importReviewedContent } from "../../packages/content-pipeline/src/import-reviewed.ts";
import { buildVercelConfig } from "../release/vercel-output.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const web = join(root, "apps/web");
const sourceRoot = join(root, "content-release");
const metadata = JSON.parse(readFileSync(join(sourceRoot, "discovery.json"), "utf8"));
const baseline = loadRelease();
const args = process.argv.slice(2);
assert.ok(args.length === 0 || (args.length === 1 && ["100", "300"].includes(args[0])), "Use 100 or 300, or omit size");
const sizes = args.length ? [Number(args[0])] : [100, 300];
const requireWeb = createRequire(join(web, "package.json"));
const astroPackage = requireWeb.resolve("astro/package.json");
const astroBin = join(dirname(astroPackage), JSON.parse(readFileSync(astroPackage, "utf8")).bin.astro);
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED:"1", WATLAS_PUBLIC_INDEXING:"0", WATLAS_SITE_URL:"" };

function inventory(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    const name = `${prefix}${entry.name}`;
    if (entry.isDirectory()) return inventory(path, `${name}/`);
    assert.ok(entry.isFile(), "Unexpected synthetic artifact");
    const bytes = readFileSync(path);
    return [{ path:name, size:bytes.length, gzip:gzipSync(bytes,{level:9}).length }];
  });
}
function git(repo, ...cmd) {
  const clean = Object.fromEntries(Object.entries(env).filter(([key]) => !key.toUpperCase().startsWith("GIT_")));
  return execFileSync("git", ["-C", repo, "-c", "user.name=Watlas synthetic lab", "-c", "user.email=lab@example.invalid", ...cmd],
    { encoding:"utf8", env:{...clean,GIT_CONFIG_NOSYSTEM:"1",GIT_CONFIG_GLOBAL:process.platform === "win32" ? "NUL" : "/dev/null"}, stdio:["ignore","pipe","pipe"],timeout:60_000 }).trim();
}

for (const size of sizes) {
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), "watlas-scale-"));
  try {
    const source = join(scratch, "source");
    const platform = join(scratch, "platform");
    const app = join(platform, "apps/web");
    mkdirSync(join(source,"schemas"), {recursive:true});
    mkdirSync(join(platform,"packages/content-pipeline"), {recursive:true});
    mkdirSync(join(platform,"packages/contracts/src"), {recursive:true});
    mkdirSync(join(platform,"packages/search/src"), {recursive:true});
    mkdirSync(app,{recursive:true});
    const schemas = [
      ["packages/contracts/src/workflow.v1.schema.json","schemas/workflow.v1.schema.json"],
      ["packages/search/src/taxonomy.json","schemas/taxonomy.vi.json"],
    ];
    for (const [local, peer] of schemas) {
      cpSync(join(root,local),join(platform,local));
      cpSync(join(root,local),join(source,peer));
    }
    const content = join(source,"content");
    cpSync(sourceRoot,content,{recursive:true});
    const discovery = structuredClone(metadata);
    for (let i = baseline.workflows.length; i < size; i++) {
      const original = baseline.workflows[i % baseline.workflows.length].definition;
      const id = `lab-workflow-${i+1}`;
      const target = join(content,id);
      cpSync(join(sourceRoot,original.id),target,{recursive:true});
      const definition = {...original,id,title:`${original.title} — Mẫu lab ${i+1}`,
        summary:`${original.summary} Mẫu kiểm thử tổng hợp ${i+1}.`,aliases:[...original.aliases,`lab workflow ${i+1}`]};
      writeFileSync(join(target,"workflow.json"),JSON.stringify(definition));
      discovery.workflows[id] = structuredClone(metadata.workflows[original.id]);
    }
    writeFileSync(join(content,"discovery.json"),JSON.stringify(discovery));
    git(source,"init","-q");
    git(source,"add",".");
    git(source,"commit","-qm","Synthetic scalability fixture (not for publication)");
    const revision = git(source,"rev-parse","HEAD");
    const start = performance.now();
    assert.equal(importReviewedContent(platform,source,revision),size);
    const importMs = performance.now()-start;
    const pin = JSON.parse(readFileSync(join(platform,"packages/content-pipeline/release.json"),"utf8"));
    const reviewed = loadRelease(join(platform,"content-release"),pin);
    mkdirSync(join(platform,"generated"));
    writeFileSync(join(platform,"generated/catalog.json"),JSON.stringify({schemaVersion:1,locale:"vi",...reviewed}));
    for (const name of ["src","package.json","astro.config.mjs","tsconfig.json"]) cpSync(join(web,name),join(app,name),{recursive:true});
    symlinkSync(join(web,"node_modules"),join(app,"node_modules"),process.platform === "win32" ? "junction" : "dir");
    const buildStart = performance.now();
    execFileSync(process.execPath,[astroBin,"build"],{cwd:app,env,stdio:["ignore","pipe","pipe"],maxBuffer:10_000_000,timeout:120_000});
    const buildMs = performance.now()-buildStart;
    const dist = join(app,"dist");
    const files = inventory(dist);
    const pages = files.filter(file=>file.path.endsWith(".html"));
    const find = path=>{ const file=files.find(entry=>entry.path===path); assert.ok(file,path); return file.gzip; };
    const config = await buildVercelConfig(dist,files,"public-access");
    assert.equal(pages.filter(file=>/^vi\/workflows\//.test(file.path)).length,size);
    console.log(JSON.stringify({ label:"synthetic lab, not published",workflows:size,
      inputFiles:Object.keys(pin.files).length,discoveryBytes:readFileSync(join(content,"discovery.json")).length,
      importMs:Math.round(importMs),buildMs:Math.round(buildMs),pages:pages.length,files:files.length,routes:config.routes.length,
      rawTotal:files.reduce((sum,file)=>sum+file.size,0),searchGzip:find("vi/search-index.json"),
      dashboardGzip:find("vi/my-workflows/index.html"),exploreGzip:find("vi/explore/index.html"),
      domainGzip:Math.max(...["ai","development","content-creation"].map(domain=>find(`vi/explore/${domain}/index.html`))),
      largestWorkflowGzip:Math.max(...pages.filter(file=>file.path.startsWith("vi/workflows/")).map(file=>file.gzip)) }));
  } finally { rmSync(scratch,{recursive:true,force:true}); }
}
