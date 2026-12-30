/** Reads the finished HTML of the map, so that a test sees what a reader gets and not what the code meant. */
import type { Workflow } from "@watlas/contracts";
import type { Session } from "@watlas/workflow-core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WorkflowMap } from "../../src/map";

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', "#x27": "'", lt: "<", gt: ">" };
const plain = (text: string) => text.replace(/&(amp|quot|#x27|lt|gt);/g, (_, name: string) => ENTITIES[name] ?? "");
const attribute = (name: string, html: string) => {
  const found = new RegExp(`\\s${name}="([^"]*)"`).exec(html)?.[1];
  return found === undefined ? undefined : plain(found);
};
const words = (html: string) => plain(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

/** A line from the row to the next one: where it begins and ends, and the points that its curve is made of. */
export type DrawnLine = { state: string; width: number; from: number; to: number; path: string };
export type DrawnRow = {
  id?: string;
  state: string;
  /** Place of the sign. */
  x: number;
  /** Words on the screen, name first. */
  seen: string;
  name: string;
  note: string;
  spoken: string;
  pressed: boolean;
  current: boolean;
  begin: boolean;
  lines: DrawnLine[];
};

const WIDTH: Record<string, number> = { done: 6, next: 3, ahead: 1.5, alternative: 1.5, unavailable: 1.25 };

export const draw = (workflow: Workflow, session: Session | null, view: string | null, locale: "vi" | "en" = "vi") =>
  renderToStaticMarkup(createElement(WorkflowMap, { locale, workflow, session, view, onPreview() {} }));

export function readMap(html: string): DrawnRow[] {
  const list = html.slice(html.indexOf("<ol"), html.indexOf("</ol>"));
  return list.split("<li ").slice(1).map((li): DrawnRow => {
    const mark = li.slice(li.indexOf('class="wm-mark"'));
    const text = mark.slice(mark.indexOf("</svg>") + 6);
    const button = text.startsWith("<button");
    const seen = text.replace(/<span class="said">.*?<\/span>/g, "");
    const lines = [...li.matchAll(/<path class="wm-way" data-state="(\w+)"( data-trunk="true")? d="([^"]*)"/g)].flatMap(([, state = "", trunk, d = ""]) =>
      d.split("M").slice(1).map((part): DrawnLine => {
        const numbers = part.match(/-?[\d.]+/g)?.map(Number) ?? [];
        const to = part.includes("V100") ? numbers.at(-3) : numbers.at(-2);
        return { state, width: trunk && state === "ahead" ? 2.5 : (WIDTH[state] ?? 0), from: numbers[0] ?? 0, to: to ?? 0, path: part };
      }),
    );
    const place = /translate\((\S+) /.exec(mark)?.[1] ?? attribute("cx", mark.slice(mark.indexOf('class="wm-pass"')));
    return {
      id: button ? attribute("data-id", text) : undefined,
      state: attribute("data-state", ` ${li}`) ?? "",
      x: Number(place),
      seen: words(seen.replace(/<(small|span)/g, " <$1")),
      name: words(/<span class="wm-name">(.*?)<\/span>|<em>(.*?)<\/em>/.exec(text)?.[0] ?? ""),
      note: words(/<small>.*<\/small>/.exec(seen)?.[0] ?? ""),
      spoken: button ? (attribute("aria-label", text) ?? "") : words(text),
      pressed: attribute("aria-pressed", text) === "true",
      current: attribute("aria-current", text) === "step",
      begin: mark.includes('class="wm-begin"'),
      lines,
    };
  });
}
