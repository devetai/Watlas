import { readFileSync } from "node:fs";
import type { Workflow } from "@watlas/contracts";
import type { Collection } from "@watlas/search";

// Expected counts come from the pinned snapshot, not from the page under test.
const release = new URL("../../../content-release/", import.meta.url);
type Metadata = { topic: string; secondaryTopics: string[]; difficulty: string; tools: string[]; intents: string[] };
export const metadata = JSON.parse(readFileSync(new URL("discovery.json", release), "utf8")) as {
  workflows: Record<string, Metadata>; collections: Collection[]; guides: { id: string }[];
};
// In catalog order, which is by ID; new entries stand last in the file.
export const library = Object.keys(metadata.workflows).sort().map(id =>
  JSON.parse(readFileSync(new URL(`${id}/workflow.json`, release), "utf8")) as Workflow);
export const inDomain = (domain: string) => library.filter(workflow => workflow.domain === domain);
export const withTopic = (topic: string) => library.filter(({ id }) => {
  const entry = metadata.workflows[id];
  return entry?.topic === topic || entry?.secondaryTopics.includes(topic);
});
export const titleOf = (id: string) => (library.find(workflow => workflow.id === id) as Workflow).title;

export const pageSize = 30;
export const firstPage = (count: number) => Math.min(count, pageSize);
export const pageCount = (count: number) => Math.ceil(count / pageSize);
