// Data-only resource limits. Keep the companion validator mirror identical.
// Representative 300-workflow capacity, not a license to accept arbitrary graphs.
export const MAX_WORKFLOWS = 300;
export const MAX_CONTENT_FILES = 5_000;
export const MAX_CONTENT_BYTES = 8_000_000;

/** Languages a workflow may be translated into. The source is always Vietnamese (ADR-021). */
export const TRANSLATION_LOCALES = ["en"] as const;
export type TranslationLocale = typeof TRANSLATION_LOCALES[number];
const name = "[a-z][a-z0-9-]{0,63}";
const locales = TRANSLATION_LOCALES.join("|");
/** Every name a content file may have. Nothing else is read, imported or published. */
export const CONTENT_PATH = new RegExp(`^(?:discovery(?:\\.(?:${locales}))?\\.json|${name}/(?:workflow\\.json|vi/${name}\\.mdx|(?:${locales})/(?:text\\.json|${name}\\.mdx)))$`);

export function contentFileLimit(path: string): number {
  // The single discovery sidecar grows with every workflow. Per-graph and
  // per-MDX limits remain unchanged; the aggregate byte cap still applies.
  if (/^discovery(?:\.[a-z]+)?\.json$/.test(path)) return 512_000;
  return path.endsWith(".json") ? 256_000 : 50_000;
}
