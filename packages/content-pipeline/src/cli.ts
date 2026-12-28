import { lstatSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import recorded from "../reviews.json" with { type: "json" };
import { loadRelease, reviewedTranslations, serializeCatalog } from "./index";
import { TRANSLATION_LOCALES } from "./limits";
import type { Reviews } from "./reviews";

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
  const data = loadRelease();
  console.log("Validated", data.workflows.length, "Vietnamese workflows,", data.discovery.collections.length, "collections,", data.discovery.guides.length, "guides from", data.sourceRevision);
  const shown = reviewedTranslations(data.files, data.translations, recorded as Reviews);
  for (const locale of TRANSLATION_LOCALES) {
    const own = shown[locale];
    console.log(own ? `${locale}: open with ${own.workflows.length} reviewed workflows, ${own.collections.length} collections, ${own.guides.length} guides` : `${locale}: closed`);
  }
} else {
  throw new Error("Expected validate or build");
}
