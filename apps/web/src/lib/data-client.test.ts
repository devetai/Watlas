import { describe, expect, it, vi } from "vitest";
import { buildSearchAssets } from "@watlas/search/build";
import { packExecution, projectExecution } from "@watlas/workflow-core";
import { readCatalog } from "../catalog";
import { readDiscovery } from "../catalog-discovery";
import { createDataClient } from "./data-client";
import { buildStaticData, staticData } from "./static-data";

const discovery = readDiscovery();
const workflow = readCatalog()[0];

/** A static deployment: file name → body, sharded so that every path is used. */
function deployment(revision = "r1", limits = { inline: 0, shard: 4_096 }) {
  const { core, shards } = buildSearchAssets(discovery.documents, revision, limits);
  const catalog = JSON.stringify({ ...JSON.parse(staticData("vi").catalog), revision });
  return new Map<string, string>([
    ["catalog", catalog], ["search/core", core], ...shards.map((body, i) => [`search/terms-${i}`, body] as const),
    [`execution/${workflow.id}`, JSON.stringify(packExecution(projectExecution(workflow)))],
  ]);
}

function serve(files: Map<string, string>) {
  const state = { files, requests: [] as string[], fail: new Set<string>() };
  const fetchImpl = vi.fn(async (input: string | URL | Request) => {
    const name = String(input).replace(/^\/vi\/data\/(.*)\.json$/, "$1");
    state.requests.push(name);
    if (state.fail.has(name)) throw new TypeError("Network error");
    const body = state.files.get(name);
    return new Response(body ?? "missing", { status: body === undefined ? 404 : 200 });
  });
  return { state, client: createDataClient(fetchImpl as typeof fetch) };
}
const reference = await serve(deployment("r1", { inline: 1e9, shard: 1e9 })).client.search("kiem thu");

describe("search data", () => {
  it("downloads nothing until used, then only the shards of the query, once", async () => {
    const { state, client } = serve(deployment());
    expect(state.requests).toEqual([]);
    const [first, second] = await Promise.all([client.search("kiem thu"), client.search("kiem thu")]);
    expect(first).toEqual(reference);
    expect(second).toEqual(reference);
    expect(reference.length).toBeGreaterThan(0);
    expect(new Set(state.requests).size).toBe(state.requests.length);
    const shards = [...state.files.keys()].filter(name => name.startsWith("search/terms-"));
    expect(state.requests.filter(name => name.startsWith("search/terms-")).length).toBeLessThan(shards.length);
    const before = state.requests.length;
    await client.search("kiểm thử");
    expect(state.requests).toHaveLength(before);
  });

  it("shares the prefetch and hides its failure until a real search", async () => {
    const { state, client } = serve(deployment());
    client.prefetchSearch();
    await client.search("prompt");
    expect(state.requests.filter(name => name === "search/core")).toHaveLength(1);
    expect(state.requests.filter(name => name === "catalog")).toHaveLength(1);

    const broken = serve(deployment());
    broken.state.fail.add("search/core");
    broken.client.prefetchSearch();
    await expect(broken.client.search("prompt")).rejects.toThrow();
  });

  it.each(["catalog", "search/core", "shard"])("fails as a whole when %s is unavailable and recovers on retry", async target => {
    const { state, client } = serve(deployment());
    const names = target === "shard" ? [...state.files.keys()].filter(name => name.startsWith("search/terms-")) : [target];
    for (const name of names) state.fail.add(name);
    await expect(client.search("kiem thu")).rejects.toThrow();
    state.fail.clear();
    expect(await client.search("kiem thu")).toEqual(reference);
  });

  it("never resolves before the last shard arrives", async () => {
    const files = deployment();
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    let held = "";
    const client = createDataClient((async (input: string) => {
      const name = input.replace(/^\/vi\/data\/(.*)\.json$/, "$1");
      if (!held && name.startsWith("search/terms-")) { held = name; await gate; }
      return new Response(files.get(name));
    }) as typeof fetch);
    let settled = false;
    const pending = client.search("kiem thu").finally(() => { settled = true; });
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(held).not.toBe("");
    expect(settled).toBe(false);
    release();
    expect(await pending).toEqual(reference);
  });

  it.each([
    ["catalog", "{"], ["catalog", "{}"], ["search/core", "null"], ["search/core", '{"format":2}'],
  ])("rejects malformed %s and re-fetches it on retry", async (name, body) => {
    const { state, client } = serve(deployment());
    const valid = state.files.get(name) as string;
    state.files.set(name, body);
    await expect(client.search("kiem thu")).rejects.toThrow();
    state.files.set(name, valid);
    expect(await client.search("kiem thu")).toEqual(reference);
  });

  it("recovers from a deployment between requests without mixing revisions", async () => {
    const { state, client } = serve(deployment("r1"));
    await client.search("newsletter");
    state.files = deployment("r2");
    expect(await client.search("kiem thu")).toEqual(reference);
    expect(state.requests.filter(name => name === "search/core")).toHaveLength(2);

    // A newer deployment without the shard this client knows about.
    const inline = serve(deployment("r1"));
    await inline.client.search("newsletter");
    inline.state.files = deployment("r2", { inline: 1e9, shard: 1e9 });
    await expect(inline.client.search("kiem thu")).rejects.toThrow();
    expect(await inline.client.search("kiem thu")).toEqual(reference);
  });

  it("gives up after one refresh when the server keeps mixing revisions", async () => {
    const files = deployment("r1");
    files.set("search/core", deployment("r2").get("search/core") as string);
    const { state, client } = serve(files);
    await expect(client.search("prompt")).rejects.toThrow(/revisions differ/);
    expect(state.requests.filter(name => name === "search/core")).toHaveLength(2);
  });
});

it("calls a workflow removed only when the site says so now", async () => {
  const { state, client } = serve(deployment());
  const name = `execution/${workflow.id}`;
  await client.execution(workflow.id);
  expect(await client.isRemoved(workflow.id)).toBe(false);
  state.files.delete(name);
  expect(await client.isRemoved(workflow.id)).toBe(true);
  state.fail.add(name);
  await expect(client.isRemoved(workflow.id)).rejects.toThrow();
  const down = createDataClient((async () => new Response("", { status: 503 })) as typeof fetch);
  await expect(down.isRemoved(workflow.id)).rejects.toThrow();
});

describe("data revision", () => {
  const revision = (limits?: { inline: number; shard: number }) => buildStaticData(limits).revision;
  it("is stable for one build and changes with the partition, even for the same content", () => {
    expect(revision()).toBe(staticData("vi").revision);
    const layouts = [{ inline: 1e9, shard: 1e9 }, { inline: 0, shard: 4_096 }, { inline: 0, shard: 4_160 }, { inline: 0, shard: 8_192 }];
    expect(new Set(layouts.map(revision)).size).toBe(layouts.length);
  });
  it("replaces an older partition of the same content instead of mixing the two", async () => {
    const files = (limits: { inline: number; shard: number }) => {
      const { catalog, search } = buildStaticData(limits);
      return new Map([["catalog", catalog], ["search/core", search.core], ...search.shards.map((body, i) => [`search/terms-${i}`, body] as const)]);
    };
    const { state, client } = serve(files({ inline: 0, shard: 4_096 }));
    await client.search("newsletter");
    state.files = files({ inline: 0, shard: 4_160 });
    expect(await client.search("kiem thu")).toEqual(reference);
    expect(state.requests.filter(name => name === "search/core")).toHaveLength(2);
  });
});

describe("execution data", () => {
  it("keeps the names of steps apart from the graph and drops those that do not fit it", async () => {
    const { state, client } = serve(deployment());
    const name = `execution/${workflow.id}`;
    const plain = JSON.parse(state.files.get(name) as string);
    const names = workflow.nodes.map(node => node.label);
    expect(client.stepNames(workflow.id)).toBeUndefined();
    state.files.set(name, JSON.stringify({ ...plain, names: { vi: names, en: names.slice(1), fr: "x" } }));
    expect(await client.execution(workflow.id)).toEqual(JSON.parse(JSON.stringify(projectExecution(workflow))));
    expect(client.stepNames(workflow.id)).toEqual(names);
    expect(client.stepNames(workflow.id, "en")).toBeUndefined();
  });

  it("fetches one workflow, deduplicates and preserves the projection", async () => {
    const { state, client } = serve(deployment());
    const [a, b] = await Promise.all([client.execution(workflow.id), client.execution(workflow.id)]);
    expect(a).toEqual(projectExecution(workflow));
    expect(b).toBe(a);
    expect(state.requests).toEqual([`execution/${workflow.id}`]);
  });
  it("rejects missing or foreign graphs and retries", async () => {
    const { state, client } = serve(deployment());
    const valid = state.files.get(`execution/${workflow.id}`) as string;
    state.files.set(`execution/${workflow.id}`, valid.replace(workflow.id, "another"));
    await expect(client.execution(workflow.id)).rejects.toThrow(/Malformed/);
    state.files.delete(`execution/${workflow.id}`);
    await expect(client.execution(workflow.id)).rejects.toThrow(/unavailable/);
    state.files.set(`execution/${workflow.id}`, valid);
    expect((await client.execution(workflow.id)).id).toBe(workflow.id);
  });
});
