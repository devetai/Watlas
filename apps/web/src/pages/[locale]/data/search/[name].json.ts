import type { APIContext } from "astro";
import { publishedLocales } from "../../../../catalog";
import { jsonResponse, staticData } from "../../../../lib/static-data";

export const prerender = true;
export function getStaticPaths() {
  return publishedLocales().flatMap(locale => {
    const { core, shards } = staticData(locale).search;
    return [["core", core], ...shards.map((body, shard) => [`terms-${shard}`, body])]
      .map(([name, body]) => ({ params: { locale, name }, props: { body } }));
  });
}
export const GET = ({ props }: APIContext<{ body: string }>) => jsonResponse(props.body);
