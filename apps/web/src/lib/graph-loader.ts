import type { ExecutionWorkflow } from "@watlas/workflow-core";

/** Absent: not loaded yet. "failed": the request or its validation failed. */
export type ExecutionGraphs = ReadonlyMap<string, ExecutionWorkflow | "failed">;

// Loads the graphs the dashboard currently wants with bounded concurrency.
// A loaded graph is never requested again; a failed one only through retry(),
// and it stays "failed" meanwhile so the page does not flicker.
export function createGraphLoader(load: (id: string) => Promise<ExecutionWorkflow>, onChange: () => void, limit = 6) {
  const graphs = new Map<string, ExecutionWorkflow | "failed">();
  const running = new Set<string>();
  const queue = new Set<string>();
  let wanted: ReadonlySet<string> = new Set();
  let disposed = false;

  async function run(id: string) {
    let result: ExecutionWorkflow | "failed";
    try { result = await load(id); }
    catch { result = "failed"; }
    running.delete(id);
    if (disposed) return;
    graphs.set(id, result);
    pump();
    onChange();
  }

  function pump() {
    for (const id of queue) {
      if (running.size >= limit) return;
      queue.delete(id);
      running.add(id);
      void run(id);
    }
  }

  return {
    graphs: graphs as ExecutionGraphs,
    /** Replaces the wanted set: IDs no longer wanted leave the queue. */
    want(ids: Iterable<string>) {
      wanted = new Set(ids);
      for (const id of queue) if (!wanted.has(id)) queue.delete(id);
      for (const id of wanted) if (!graphs.has(id) && !running.has(id)) queue.add(id);
      pump();
    },
    retry() {
      for (const id of wanted) if (graphs.get(id) === "failed" && !running.has(id)) queue.add(id);
      pump();
    },
    get retrying() {
      return [...wanted].some(id => graphs.get(id) === "failed" && (running.has(id) || queue.has(id)));
    },
    dispose() {
      disposed = true;
      queue.clear();
    },
  };
}
