import type { APIContext } from "astro";
import { jsonResponse, staticData } from "../../../../lib/static-data";

export const prerender = true;
export function getStaticPaths() {
  const { core, shards } = staticData().search;
  return [["core", core], ...shards.map((body, shard) => [`terms-${shard}`, body])]
    .map(([name, body]) => ({ params: { name }, props: { body } }));
}
export const GET = ({ props }: APIContext<{ body: string }>) => jsonResponse(props.body);
