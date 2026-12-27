import { readFileSync } from "node:fs";
import type { Workflow } from "@watlas/contracts";
import type { Collection } from "@watlas/search";

// Expected counts come from the pinned snapshot, not from the page under test.
const release = new URL("../../../content-release/", import.meta.url);
type Metadata = { topic: string; difficulty: string; tools: string[]; intents: string[] };
export const metadata = JSON.parse(readFileSync(new URL("discovery.json", release), "utf8")) as {
  workflows: Record<string, Metadata>; collections: Collection[]; guides: { id: string }[];
};
export const library = Object.keys(metadata.workflows).map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, release), "utf8")) as Workflow);
export const inDomain = (domain: string) => library.filter(workflow => workflow.domain === domain);
export const withTopic = (topic: string) => library.filter(workflow => metadata.workflows[workflow.id]?.topic === topic);

export const pageSize = 30;
export const firstPage = (count: number) => Math.min(count, pageSize);
export const pageCount = (count: number) => Math.ceil(count / pageSize);
