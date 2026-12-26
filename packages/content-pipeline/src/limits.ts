// Data-only resource limits. Keep the companion validator mirror identical.
// Representative 300-workflow capacity, not a license to accept arbitrary graphs.
export const MAX_WORKFLOWS = 300;
export const MAX_CONTENT_FILES = 5_000;
export const MAX_CONTENT_BYTES = 8_000_000;

export function contentFileLimit(path: string): number {
  // The single discovery sidecar grows with every workflow. Per-graph and
  // per-MDX limits remain unchanged; the aggregate byte cap still applies.
  if (path === "discovery.json") return 512_000;
  return path.endsWith(".json") ? 256_000 : 50_000;
}
