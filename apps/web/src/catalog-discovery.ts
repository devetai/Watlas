import type { Collection } from "@watlas/search";

// Trusted normalized discovery data is produced by the build-only pipeline.
export { readDiscovery } from "./catalog";

/** Learning paths are collections whose order matters; the ID prefix marks them. */
export const isLearningPath = (collection: Collection) => collection.id.startsWith("path-");
