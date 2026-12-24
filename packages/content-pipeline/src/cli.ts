import { lstatSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, serializeCatalog } from "./index";

const mode = process.argv[2] ?? "validate";
if (mode === "build") {
  const output = serializeCatalog();
  const dir = fileURLToPath(new URL("../../../generated/", import.meta.url));
  mkdirSync(dir, { recursive: true });
  if (!lstatSync(resolve(dir)).isDirectory()) throw new Error("Unsafe output directory");
  const temp = join(dir, `catalog-${process.pid}.tmp`);
  writeFileSync(temp, output, { flag: "wx" });
  renameSync(temp, join(dir, "catalog.json"));
  console.log("Built generated/catalog.json");
} else if (mode === "validate") {
  console.log("Validated", loadCatalog().length, "pinned Vietnamese workflow fixtures");
} else {
  throw new Error("Expected validate or build");
}
