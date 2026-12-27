/** Permanent redirects, answered by the host with 308. A key is a path that readers may type or
 * that a page once had; a value is a page that exists. Both are checked in every release.
 * When a page gets another address, add its old one here and never remove it. */
export const REDIRECTS: Readonly<Record<string, string>> = {
  "/vi/": "/",
  "/vi/workflows/": "/vi/explore/"
};
