import { buildDiscovery, type DiscoveryData } from "@watlas/search";
import { readCatalog } from "./catalog";
import metadata from "./data/discovery.json";

// Build-only: Astro static routes read the trusted catalog and validated private
// discovery sidecar. Client code receives only serializable metadata/index artifacts.
export function readDiscovery(): DiscoveryData {
  return buildDiscovery(readCatalog(), metadata);
}
