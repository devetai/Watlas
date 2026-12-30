import { readFileSync } from "node:fs";
import type { Workflow } from "@watlas/contracts";

type Part = { workflows: { definition: Workflow }[] };

/** Written by `pnpm content:build`, which `pnpm test` runs first. */
const catalog = JSON.parse(readFileSync(new URL("../../../../generated/catalog.json", import.meta.url), "utf8")) as Part & { translations: { en: Part } };
const definitions = (part: Part) => part.workflows.map(workflow => workflow.definition);

export const real = { vi: definitions(catalog), en: definitions(catalog.translations.en) };
