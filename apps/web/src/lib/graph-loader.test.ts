import type { ExecutionWorkflow } from "@watlas/workflow-core";
import { expect, it, vi } from "vitest";
import { createGraphLoader } from "./graph-loader";

const graph = (id: string) => ({ id }) as ExecutionWorkflow;
function setup(limit?: number) {
  const requests: { id: string; resolve: () => void; reject: () => void }[] = [];
  const onChange = vi.fn();
  const load = vi.fn((id: string) => new Promise<ExecutionWorkflow>((resolve, reject) => {
    requests.push({ id, resolve: () => resolve(graph(id)), reject: () => reject(new Error("offline")) });
  }));
  return { requests, onChange, load, loader: createGraphLoader(load, onChange, limit) };
}
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

it("bounds concurrency, never repeats a request and drops IDs that are no longer wanted", async () => {
  const { requests, loader, load, onChange } = setup(2);
  loader.want(["a", "b", "c", "d"]);
  loader.want(["a", "b", "c", "d"]);
  expect(load.mock.calls.flat()).toEqual(["a", "b"]);
  loader.want(["a", "b", "d"]);
  requests[0].resolve();
  await settle();
  expect(load.mock.calls.flat()).toEqual(["a", "b", "d"]);
  requests[1].resolve();
  requests[2].resolve();
  await settle();
  loader.want(["a", "b", "d"]);
  expect(load).toHaveBeenCalledTimes(3);
  expect([...loader.graphs.keys()]).toEqual(["a", "b", "d"]);
  expect(onChange).toHaveBeenCalledTimes(3);
});

it("retries only failed graphs that are still wanted, keeping them failed meanwhile", async () => {
  const { requests, loader, load } = setup();
  loader.want(["a", "b", "gone"]);
  requests[0].resolve();
  requests[1].reject();
  requests[2].reject();
  await settle();
  loader.want(["a", "b"]);
  expect(load).toHaveBeenCalledTimes(3);
  expect(loader.retrying).toBe(false);
  loader.retry();
  loader.retry();
  expect(load.mock.calls.flat().slice(3)).toEqual(["b"]);
  expect(loader.graphs.get("b")).toBe("failed");
  expect(loader.retrying).toBe(true);
  requests[3].resolve();
  await settle();
  expect(loader.graphs.get("b")).toEqual(graph("b"));
  expect(loader.retrying).toBe(false);
});

it("ignores results and starts nothing after dispose", async () => {
  const { requests, loader, load, onChange } = setup(1);
  loader.want(["a", "b"]);
  loader.dispose();
  requests[0].resolve();
  await settle();
  expect(load).toHaveBeenCalledTimes(1);
  expect(loader.graphs.size).toBe(0);
  expect(onChange).not.toHaveBeenCalled();
});

it("repeats a request that fails after a retry was asked for while it was running, once", async () => {
  const { requests, loader, load, onChange } = setup();
  expect(loader.retry()).toBe(false);
  loader.want(["a"]);
  expect(loader.retry()).toBe(true);
  requests[0].reject();
  await settle();
  expect(load).toHaveBeenCalledTimes(2);
  expect(loader.graphs.has("a")).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
  requests[1].reject();
  await settle();
  expect(load).toHaveBeenCalledTimes(2);
  expect(loader.graphs.get("a")).toBe("failed");
});

it("forgets the failure of a workflow that stops being wanted", async () => {
  const { requests, loader, load } = setup();
  loader.want(["a"]);
  requests[0].reject();
  await settle();
  loader.want([]);
  loader.want(["a"]);
  expect(load).toHaveBeenCalledTimes(2);
});
