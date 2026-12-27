// Prove that the release can be rebuilt: build the same sources again in another
// directory, time zone and locale, and require byte-identical output.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRelease, exportSources, manifestDifferences, projectRoot } from "./isolated-build.mjs";

const scratch = await mkdtemp(join(tmpdir(), "watlas-reproduce-"));
try {
  const reviewed = JSON.parse(await readFile(join(projectRoot, "release-output/manifest.json"), "utf8").catch(() => {
    throw new Error("Run pnpm build and pnpm release:manifest first");
  }));
  const copy = join(scratch, "a different directory");
  await exportSources(copy, null);
  const rebuilt = await buildRelease(copy, { TZ: "Pacific/Kiritimati", LANG: "tr_TR.UTF-8", LC_ALL: "tr_TR.UTF-8" });
  const differences = manifestDifferences(reviewed, rebuilt);
  if (differences.length) {
    throw new Error(`Build is not reproducible, ${differences.length} files differ: ${differences.slice(0, 10).join(", ")}`);
  }
  console.log(`Reproducible build PASS (${rebuilt.files.length} files are byte-identical in another directory, time zone and locale).`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
