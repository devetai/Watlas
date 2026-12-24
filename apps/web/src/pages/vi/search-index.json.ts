import { buildSearchIndex } from "@watlas/search";
import { readDiscovery } from "../../catalog-discovery";

export const prerender = true;

export function GET() {
  return new Response(buildSearchIndex(readDiscovery().documents), {
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
