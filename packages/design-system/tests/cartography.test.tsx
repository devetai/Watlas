import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Chain } from "../src/cartography/chain";
import { Cover } from "../src/cartography/cover";
import { Figure } from "../src/cartography/figure";
import type { Field, Graph, GraphNode, LineState, RouteStates, StepKind } from "../src/cartography/graph";
import { HeroRoute } from "../src/cartography/hero-route";
import { LargeRoute } from "../src/cartography/large-route";
import { layout, NEAR } from "../src/cartography/layout";
import { LibraryMotif } from "../src/cartography/library-motif";
import { type Connection, curve, openBands, read, readRows, shade, shadePath, spread, statedPaths, statedPieces, stepRange, strandPaths, track, wayCount } from "../src/cartography/route";
import { signPath } from "../src/cartography/placed-marks";
import { RouteKey } from "../src/cartography/route-key";
import { SignLegend } from "../src/cartography/sign-legend";
import { StepSign } from "../src/cartography/step-sign";
import { Strand } from "../src/cartography/strand";
import { Strip } from "../src/cartography/strip";
import { WideRoute } from "../src/cartography/wide-route";

type Definition = Omit<Graph, "nodes"> & { id: string; domain: Field; nodes: readonly (GraphNode & { label: string })[] };
type Part = { workflows: { definition: Definition }[] };

/** Written by `pnpm content:build`, which `pnpm test` runs first. */
const catalog = JSON.parse(readFileSync(new URL("../../../generated/catalog.json", import.meta.url), "utf8")) as Part & { translations: { en: Part } };
const real = [...catalog.workflows, ...catalog.translations.en.workflows].map(workflow => workflow.definition);

/** Choices one after another, each with branches of one step that meet again. */
function inARow(choices: number, ways: number): Graph {
  const nodes: GraphNode[] = [{ id: "start", type: "start" }];
  const edges: { id: string; source: string; target: string; option?: string }[] = [];
  const connect = (source: string, target: string, option?: string) => edges.push({ id: `e${edges.length}`, source, target, option });
  let last = ["start"];
  for (let c = 0; c < choices; c++) {
    nodes.push({ id: `d${c}`, type: "decision" });
    for (const source of last) connect(source, `d${c}`);
    last = Array.from({ length: ways }, (_, k) => {
      nodes.push({ id: `s${c}-${k}`, type: "action" });
      connect(`d${c}`, `s${c}-${k}`, `o${k}`);
      return `s${c}-${k}`;
    });
  }
  nodes.push({ id: "end", type: "end" });
  for (const source of last) connect(source, "end");
  return { entryNode: "start", nodes, edges };
}

/** Steps that lead forward to other steps, from a fixed seed. */
function anyGraph(size: number, seed: number): Graph {
  let state = seed;
  const random = (below: number) => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * below);
  };
  const nodes: GraphNode[] = [];
  const edges: { id: string; source: string; target: string; option?: string }[] = [];
  for (let i = 0; i < size; i++) {
    const last = i === size - 1;
    const choice = i > 0 && i < size - 2 && random(3) === 0;
    nodes.push({ id: `n${i}`, type: i === 0 ? "start" : last ? "end" : choice ? "decision" : "action" });
    if (last) continue;
    edges.push({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}`, option: choice ? "o0" : undefined });
    if (!choice) continue;
    for (let k = 1; k < 2 + random(4); k++) edges.push({ id: `e${i}-${k}`, source: `n${i}`, target: `n${i + 1 + random(size - i - 1)}`, option: `o${k}` });
  }
  return { entryNode: "n0", nodes, edges };
}
/** Lane of a connection at a place on its way. */
const laneAt = ({ start, end, from, via, to }: Connection, k: number) => (k === start ? from : k === end ? to : via);

const made = [inARow(1, 2), inARow(4, 3), inARow(3, 10), ...Array.from({ length: 40 }, (_, seed) => anyGraph(8 + seed * 2, seed + 1))];

/**
 * The approved mockup drew one line for every way through the graph, evenly spread, and put a step at the mean of its ways.
 * That is easy to believe and impossible for many choices. Here it is the measure for the layout that does not list ways.
 */
function approved({ entryNode, nodes, edges }: Graph, along: (place: number) => number, half: number): string[] {
  const ways: string[][] = [];
  const place = new Map<string, number>();
  (function walk(id: string, seen: string[]) {
    const way = [...seen, id];
    place.set(id, Math.max(place.get(id) ?? 0, seen.length));
    const next = edges.filter(edge => edge.source === id);
    if (!next.length) ways.push(way);
    for (const edge of next) walk(edge.target, way);
  })(entryNode, []);
  const spread = ways.map((_, i) => (ways.length > 1 ? -1 + (2 * i) / (ways.length - 1) : 0));
  const lane = new Map(nodes.map(({ id }) => {
    const on = spread.filter((_, i) => ways[i]?.includes(id));
    return [id, on.length === ways.length ? 0 : on.reduce((a, b) => a + b, 0) / on.length];
  }));
  const places = Array.from({ length: Math.max(...place.values()) + 1 }, (_, k) => k);
  return ways.map((way, i) => {
    const across = places.map(k => {
      const own = way.find(id => place.get(id) === k);
      return (own ? (lane.get(own) ?? 0) : (spread[i] ?? 0)) * half;
    });
    return curve(places.map(along), across);
  });
}

/** Four branches that join one after another. No workflow does it yet. */
const joins: Graph = {
  entryNode: "start",
  nodes: ["start", "a", "b", "c", "d", "ab", "abc", "end"].map((id): GraphNode => ({ id, type: id === "start" ? "decision" : id === "end" ? "end" : "action" })),
  edges: [["start", "a"], ["start", "b"], ["start", "c"], ["start", "d"], ["a", "ab"], ["b", "ab"], ["ab", "abc"], ["c", "abc"], ["abc", "end"], ["d", "end"]].map(
    ([source = "", target = ""], i) => ({ id: `e${i}`, source, target, option: source === "start" ? target : undefined }),
  ),
};

describe("geometry", () => {
  it("equals the approved drawings for every real workflow", () => {
    expect(real.length).toBeGreaterThan(0);
    for (const graph of [...real, { ...joins, id: "joins" }]) {
      const along = (place: number) => place * 11;
      const reading = read(graph);
      expect(strandPaths(reading, reading.ranks.map((_, k) => along(k)), 40), graph.id).toEqual(approved(graph, along, 40));
    }
  });

  it("counts ways and steps", () => {
    expect(wayCount(inARow(3, 2))).toBe(8);
    expect(stepRange(inARow(3, 2))).toEqual([6, 6]);
    for (const graph of real) expect(wayCount(graph)).toBe(read(graph).breadth);
  });

  it.each([["ranks", read], ["rows", readRows]] as const)("keeps everything apart in %s", (_, reader) => {
    for (const graph of [...real, ...made]) {
      const { ranks, lane, passes, connections } = reader(graph);
      const { extent } = layout(graph);
      const least = extent ? NEAR / extent - 1e-6 : 0;
      ranks.forEach((ids, k) => {
        // Branches that lead to the same step may gather in its column.
        const gathered = new Map(passes.filter(pass => pass.rank === k).map(pass => [`${pass.target} ${pass.lane}`, pass.lane]));
        const signs = [...ids.map(id => lane.get(id) ?? 0), ...gathered.values()].sort((a, b) => a - b);
        signs.slice(1).forEach((at, i) => {
          expect(at - (signs[i] ?? 0)).toBeGreaterThanOrEqual(least);
        });
        // A line on its way to a later step keeps the same distance from every step it passes.
        for (const passing of connections.filter(({ start, end }) => start < k && k < end)) {
          for (const id of ids) expect(Math.abs(laneAt(passing, k) - (lane.get(id) ?? 0))).toBeGreaterThanOrEqual(least);
        }
      });
    }
  });

  it("shows every connection from step to step", () => {
    for (const graph of [...real, ...made]) {
      const reading = read(graph);
      const { connections, strands } = reading;
      const drawn = new Set(statedPieces(graph, reading).map(piece => `${piece.k} ${piece.from} ${piece.to}`));
      expect(new Set(strands.flatMap(strand => strand.edges)).size).toBe(graph.edges.length);
      for (const connection of connections) {
        for (let k = connection.start + 1; k <= connection.end; k++) {
          expect(drawn).toContain(`${k} ${laneAt(connection, k - 1)} ${laneAt(connection, k)}`);
        }
      }
    }
  });

  it("finishes where the ways could never be listed", () => {
    const graph = inARow(60, 3);
    expect(read(graph).strands.length).toBeLessThanOrEqual(graph.edges.length);
    expect(wayCount(graph)).toBe(3 ** 60);
  }, 10_000);

  it("draws a shared piece once, with the strongest state", () => {
    const graph: Graph = {
      entryNode: "a",
      nodes: [{ id: "a", type: "decision" }, { id: "b", type: "action" }, { id: "c", type: "end" }],
      edges: [{ id: "ab", source: "a", target: "b", option: "x" }, { id: "ac", source: "a", target: "c", option: "y" }, { id: "bc", source: "b", target: "c" }],
    };
    const states: RouteStates = { lines: { ab: "done", bc: "next", ac: "alternative" } };
    const drawn = statedPieces(graph, read(graph), states);
    expect(new Set(drawn.map(piece => `${piece.k} ${piece.from} ${piece.to}`)).size).toBe(drawn.length);
    expect(drawn.map(piece => piece.state)).toEqual(["alternative", "alternative", "next", "done"] satisfies LineState[]);
    // Shading only between branches that are both open.
    expect(openBands(graph, read(graph), states, 40)(1)).toEqual([]);
    expect(openBands(graph, read(graph), {}, 40)(1)).toHaveLength(2);
  });
});

/** Every sign in the HTML of a drawing with its place, read back from the path data: how a shape goes on after its first point tells its kind. */
function signsOf(html: string) {
  const shapes = (Object.keys(signPath) as StepKind[]).map(kind => {
    const [, dx = "", dy = "", rest = ""] = /^M(-?[\d.]+) ?(-?[\d.]+)(.*)$/.exec(signPath[kind](0, 0)) ?? [];
    return { kind, dx: Number(dx), dy: Number(dy), rest };
  });
  return [...html.matchAll(/<g class="node"(?: data-state="(\w+)")?>(?:<path class="halo"[^>]*><\/path>)?<path d="([^"]*)"/g)].flatMap(([, state = "open", d = ""]) =>
    d.split("M").slice(1).map(part => {
      const [, x = "", y = "", rest = ""] = /^(-?[\d.]+) ?(-?[\d.]+)(.*)$/.exec(part) ?? [];
      const found = shapes.find(shape => shape.rest === rest);
      return { state, kind: found?.kind, x: Number(x) - (found?.dx ?? 0), y: Number(y) - (found?.dy ?? 0) };
    }),
  );
}

describe("drawings", () => {
  const first = real.find(graph => read(graph).breadth > 2) as Definition;
  const props = { graph: first, field: first.domain };
  const routes = real.slice(0, 5).map(graph => ({ id: graph.id, field: graph.domain, graph }));
  const names = Object.fromEntries(first.nodes.map(node => [node.id, node.label]));
  const branches = Object.fromEntries(first.edges.filter(edge => edge.option).map(edge => [edge.id, `branch ${edge.option}`]));
  const drawings: Record<string, (label?: string) => ReactElement> = {
    figure: label => <Figure {...props} label={label} />,
    chain: label => <Chain routes={routes} label={label} />,
    cover: label => <Cover routes={routes} marks label={label} />,
    strand: label => <Strand {...props} label={label} />,
    strip: label => <Strip {...props} label={label} />,
    motif: label => <LibraryMotif field="ai" graphs={real.slice(0, 9)} label={label} />,
    sign: label => <StepSign kind="decision" label={label} />,
  };

  /** The points of every bend and straight piece of a path, however it is written. */
  const spots = (d: string, part = 1) => {
    const found: string[] = [];
    let [x, y] = [0, 0];
    let last = [0, 0];
    const pieces: string[] = [];
    for (const [, command = "", rest = ""] of d.matchAll(/([MLCchvs])([^MLCchvs]*)/g)) {
      const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const from = [x, y];
      const go = (a: number, b: number) => {
        [x, y] = [Math.round(a * 10) / 10, Math.round(b * 10) / 10];
      };
      const near = (a = 0, b = 0) => `${Math.round(a * part) / part},${Math.round(b * part) / part}`;
      if (command === "M") {
        go(n[0] ?? 0, n[1] ?? 0);
        continue;
      }
      let bend: number[] | undefined;
      if (command === "L") go(n[0] ?? 0, n[1] ?? 0);
      if (command === "h") go(x + (n[0] ?? 0), y);
      if (command === "v") go(x, y + (n[0] ?? 0));
      if (command === "C") bend = n;
      if (command === "c") bend = n.map((value, i) => value + (from[i % 2] ?? 0));
      if (command === "s") bend = [2 * (from[0] ?? 0) - (last[0] ?? 0), 2 * (from[1] ?? 0) - (last[1] ?? 0), ...n.map((value, i) => value + (from[i % 2] ?? 0))];
      if (bend) {
        last = [bend[2] ?? 0, bend[3] ?? 0];
        go(bend[4] ?? 0, bend[5] ?? 0);
        found.push(`${near(...from)} ${near(bend[0], bend[1])} ${near(bend[2], bend[3])} ${near(x, y)}`);
      } else {
        // A straight piece may be one command for several places: compare it unit by unit of the steps.
        const [dx, dy] = [x - (from[0] ?? 0), y - (from[1] ?? 0)];
        const parts = Math.max(1, Math.round((Math.abs(dx) + Math.abs(dy)) / 20));
        // Named by its beginning, also when it is drawn from its end.
        const first = dx + dy < 0 ? 1 : 0;
        for (let i = first; i < parts + first; i++) pieces.push(`${near((from[0] ?? 0) + (dx * i) / parts, (from[1] ?? 0) + (dy * i) / parts)}`);
      }
    }
    return { bends: found, straight: pieces };
  };
  it("draws a short path with the same places as the long one, and no piece twice", () => {
    for (const graph of real) for (const upright of [false, true]) {
      const reading = read(graph);
      const along = reading.ranks.map((_, i) => i * 20);
      const lines = reading.strands.map(({ lanes }) => spread(lanes, 12));
      const long = spots(lines.map(line => curve(along, line, upright)).join(""));
      const short = spots(track(along, lines, { upright }));
      expect(new Set(short.bends), graph.id).toEqual(new Set(long.bends));
      expect(new Set(short.straight), graph.id).toEqual(new Set(long.straight));
      expect(new Set(short.bends).size, graph.id).toBe(short.bends.length);
      expect(new Set(short.straight).size, graph.id).toBe(short.straight.length);
    }
  });

  it("draws lines with a state and their shading in few paths, piece for piece the same", () => {
    const [step, half, wide] = [20, 12, 120];
    for (const graph of [...real, ...made.slice(0, 12)]) {
      const reading = read(graph);
      const along = reading.ranks.map((_, i) => i * step);
      const gap = (k: number) => [along[k - 1] ?? 0, along[k] ?? 0];
      // A choice is made at every second step, so that all states come.
      const kinds: LineState[] = ["done", "next", "ahead", "alternative", "unavailable"];
      for (const states of [{}, { lines: Object.fromEntries(graph.edges.map((edge, i) => [edge.id, kinds[i % 5] ?? "ahead"])) }] satisfies RouteStates[]) {
        const pieces = statedPieces(graph, reading, states);
        const paths = statedPaths(graph, reading, states, along, half);
        expect(paths.length).toBe(new Set(pieces.map(({ state, trunk }) => `${state} ${trunk}`)).size);
        for (const { state, trunk, d } of paths) {
          const own = pieces.filter(piece => piece.state === state && piece.trunk === trunk);
          const [long, short] = [own.map(piece => curve(gap(piece.k), [piece.from * half, piece.to * half])).join(""), d].map(path => spots(path));
          expect([...(short?.bends ?? [])].sort()).toEqual([...(long?.bends ?? [])].sort());
          expect([...(short?.straight ?? [])].sort()).toEqual([...(long?.straight ?? [])].sort());
          // A dash begins at every place.
          if (state === "alternative" || state === "unavailable") expect(d.match(/M/g)).toHaveLength(own.length);
        }
        const bandAt = openBands(graph, reading, states, wide);
        const long = spots(along.map((_, k) => (k && bandAt(k).length ? shade(gap(k), bandAt(k), 6).join("") : "")).join(""), 10);
        const short = spots(shadePath(graph, reading, states, along, wide, 6), 10);
        // Shading is rounded to whole numbers: half a unit is lost here or there.
        // A line may be drawn from its end to its beginning.
        const forth = (points: string[]) => (Number(points[0]?.split(",")[0]) > Number(points.at(-1)?.split(",")[0]) ? points.reverse() : points);
        const numbers = (pieces: string[]) => pieces.map(piece => forth(piece.split(" ")).flatMap(point => point.split(",").map(Number)));
        const missing = (some: string[], all: string[]) => numbers(some).filter(one => !numbers(all).some(other => one.every((n, i) => Math.abs(n - (other[i] ?? NaN)) < 0.61)));
        for (const part of ["bends", "straight"] as const) {
          expect(missing(long[part], short[part]), graph.entryNode).toEqual([]);
          expect(missing(short[part], long[part]), graph.entryNode).toEqual([]);
        }
      }
    }
  });

  it("puts every sign in its place, also when many are one path", () => {
    for (const graph of real) {
      const { rank, ranks, lane } = read(graph);
      const active = graph.nodes[1]?.id ?? "";
      const states: RouteStates = { steps: { [graph.entryNode]: "done", [active]: "active" } };
      const html = renderToStaticMarkup(<Strip graph={graph} field={graph.domain} scale={1} states={states} />);
      const signs = signsOf(html);
      expect(signs).toHaveLength(graph.nodes.length);
      for (const { id, type } of graph.nodes) {
        const x = 16 + (rank.get(id) ?? 0) * 2 * Math.round(324 / (ranks.length - 1) / 2);
        const y = ((lane.get(id) ?? 0) * 25 * (read(graph).breadth - 1)) / 2;
        const sign = signs.find(one => Math.abs(one.x - x) < 0.11 && Math.abs(one.y - y) < 0.11);
        expect([sign?.kind, sign?.state], `${graph.id} ${id}`).toEqual([type, states.steps?.[id] ?? "open"]);
      }
      expect(html.match(/class="halo"/g)).toHaveLength(1);
      expect(html.match(/class="core"/g)).toHaveLength(1);
    }
  });

  it("names each sign once, under the place where it comes first", () => {
    const names = { start: "Begin", action: "Do", decision: "Choose", checkpoint: "Check", end: "Finish" };
    const graph = real.find(({ id }) => id === "debug-reproduction") as Definition;
    const html = renderToStaticMarkup(<SignLegend graph={graph} field={graph.domain} names={names} caption="One route" />);
    const { rank } = read(graph);
    for (const [kind, name] of Object.entries(names)) {
      const first = Math.min(...graph.nodes.filter(node => node.type === kind).map(node => rank.get(node.id) ?? 0)) + 1;
      expect(html).toMatch(new RegExp(`<li data-place="${first}"><svg[^>]*aria-hidden="true".*?</svg>${name}</li>`));
      expect(html.split(`>${name}<`)).toHaveLength(2);
    }
    expect(html).toMatch(/^<figure[^>]*><svg[^>]*aria-hidden="true"/);
    expect(html).not.toMatch(/\sstyle=|NaN|undefined/);
    const long = real.find(other => read(other).ranks.length > 8) as Definition;
    expect(() => renderToStaticMarkup(<SignLegend graph={long} field={long.domain} names={names} caption="" />)).toThrow("eight places");
  });

  it.each(Object.entries(drawings))("%s is hidden without a name and an image with one", (_, drawing) => {
    expect(renderToStaticMarkup(drawing())).toMatch(/^<svg[^>]*aria-hidden="true"/);
    const named = renderToStaticMarkup(drawing("A name"));
    expect(named).toMatch(/^<svg[^>]*role="img" aria-label="A name"/);
    expect(named.slice(0, named.indexOf(">"))).not.toContain("aria-hidden");
  });

  it("needs no style attribute and writes no broken number", () => {
    const step = Object.fromEntries(first.nodes.map(node => [node.id, { name: node.label, said: node.type }]));
    const said = Object.fromEntries(Object.entries(branches).map(([id, name]) => [id, { name, said: "" }]));
    const all = [
      ...Object.values(drawings).map(drawing => drawing()),
      <WideRoute key="choice" {...props} names="choice" label="x" steps={names} branches={branches} />,
      <WideRoute key="here" {...props} names="here" label="x" here="here" states={{ steps: { [first.entryNode]: "active" } }} />,
      <LargeRoute key="large" {...props} label="x" steps={step} branches={said} view={null} onOpen={() => {}} />,
      <RouteKey key="key" field="ai" title="Key" steps={[{ kind: "action", name: "Action" }]} lines={[{ state: "done", name: "walked" }]} />,
      // A path of one workflow without any choice, and covers without one.
      <Cover key="plain" routes={[{ id: "plain", field: "ai", graph: anyGraph(4, 1) }]} marks />,
    ].map(part => renderToStaticMarkup(part)).join("");
    expect(all).not.toMatch(/\sstyle=|NaN|Infinity|undefined/);
  });

  it.each([0.8, 1])("keeps the ring of the reader clear of the branch beside it in a strip, size %s", scale => {
    // Half of the ring and of the widest sign, with their lines.
    const least = (12.5 + 0.75 + 8.5 + 0.7) * scale;
    for (const graph of real) {
      const { ranks, lane } = read(graph);
      const active = ranks.find(ids => ids.length > 1)?.[0];
      if (!active) continue;
      const html = renderToStaticMarkup(<Strip graph={graph} field={graph.domain} scale={scale} states={{ steps: { [active]: "active" } }} />);
      const signs = signsOf(html);
      const places = signs.map(({ x, y }) => [x * scale, y * scale]);
      expect(places).toHaveLength(graph.nodes.length);
      const own = places[signs.findIndex(({ state }) => state === "active")] ?? [];
      const beside = places.filter(place => place !== own && place[0] === own[0]);
      expect(beside.length, `${graph.id} ${lane.get(active)}`).toBeGreaterThan(0);
      for (const place of beside) expect(Math.abs((place[1] ?? 0) - (own[1] ?? 0)), graph.id).toBeGreaterThan(least + 1);
    }
  });

  const heroOf = (graph: Definition, options: Record<string, string>) => (
    <HeroRoute graph={graph} field={graph.domain} titleId="hero" title="Title" lang="vi" label="Steps" steps={Object.fromEntries(graph.nodes.map(node => [node.id, node.label]))} options={options} facts={<p>facts</p>} marks={{ decision: "choose", checkpoint: "check" }} />
  );

  it("draws the hero once for each form, with one list, one trunk and no style attribute", () => {
    const fits = real.filter(graph => {
      const { passes, breadth, ranks, shared } = read(graph);
      return passes.length === 0 && breadth <= 3 && ranks.every(ids => ids.some(shared) || ids.length === breadth);
    });
    expect(fits.length).toBeGreaterThan(50);
    for (const graph of fits) {
      const names = Object.fromEntries(graph.edges.filter(edge => edge.option).map(edge => [edge.id, `branch ${edge.option}`]));
      const html = renderToStaticMarkup(heroOf(graph, names));
      expect(html).not.toMatch(/\sstyle=|NaN|undefined/);
      expect(html.match(/<ol/g)).toHaveLength(1);
      expect(html.match(/<li/g)).toHaveLength(graph.nodes.length);
      expect(html.match(/stroke-width="3.5"/g)).toHaveLength(2);
      for (const name of Object.values(names)) expect(html.split(`>${name}<`)).toHaveLength(2);
      // The styles know these places and widths, and no others.
      const css = readFileSync(new URL("../src/cartography/hero-route.css", import.meta.url), "utf8");
      for (const [, name, value] of html.matchAll(/(data-(?:lane|of))="([^"]+)"/g)) {
        expect(css, `${graph.id} ${name} ${value}`).toContain(`[${name}="${value}"]`);
      }
    }
  });

  it("refuses a hero that it cannot show", () => {
    const four = real.find(graph => read(graph).breadth > 3) as Definition;
    const pass = real.find(graph => read(graph).passes.length > 0) as Definition;
    const uneven = real.find(graph => {
      const { passes, breadth, ranks, shared } = read(graph);
      return passes.length === 0 && breadth === 3 && ranks.some(ids => !ids.some(shared) && ids.length < breadth);
    }) as Definition;
    for (const graph of [four, pass, uneven]) expect(() => renderToStaticMarkup(heroOf(graph, {}))).toThrow("HeroRoute");
  });

  it("puts one sign for each step into the drawing across the page, outside the part that is stretched", () => {
    for (const graph of real) {
      const html = renderToStaticMarkup(<WideRoute graph={graph} field={graph.domain} names="choice" label="x" steps={{}} branches={{}} />);
      const [, stretched = "", signs = ""] = /^<div[^>]*><svg class="route-art"[^>]*>(<svg [^>]*preserveAspectRatio="none">.*?<\/svg>)(.*?<\/g>)<\/svg>/.exec(html) ?? [];
      expect(stretched, graph.id).not.toContain("node");
      const own = signs.replace(/<svg x="[^"]*" y="[^"]*">.*?<\/svg>/g, "<other>");
      const count = (kinds: StepKind[]) => graph.nodes.filter(node => kinds.includes(node.type)).length;
      expect([own.match(/<rect/g)?.length ?? 0, own.match(/<circle/g)?.length ?? 0, own.match(/<other>/g)?.length ?? 0], graph.id)
        .toEqual([count(["action"]), count(["start"]), count(["decision", "checkpoint", "end"])]);
      const { ranks, rank, lane, breadth } = read(graph);
      // Where a sign stands across: in the middle when all ways pass it, else in its lane.
      const across = [...signs.matchAll(/ c?y="([\d.]+)%"/g)].map(([, y]) => Number(y));
      expect(across.filter(y => y === 50).length, graph.id).toBe(graph.nodes.filter(({ id }) => !lane.get(id)).length);
      expect(new Set([...signs.matchAll(/ c?x="([\d.]+)%"/g)].map(([, x]) => x)).size, graph.id).toBe(ranks.length);
      expect([rank.size, breadth > 1]).toEqual([graph.nodes.length, across.some(y => y !== 50)]);
    }
  });

  it("names every branch once and every step of the large map", () => {
    const html = renderToStaticMarkup(<WideRoute {...props} names="choice" label="x" steps={names} branches={branches} />);
    for (const name of Object.values(branches)) expect(html.split(`>${name}<`)).toHaveLength(2);
    const large = renderToStaticMarkup(
      <LargeRoute {...props} label="Map" steps={Object.fromEntries(first.nodes.map(node => [node.id, { name: node.label, said: "kind" }]))} branches={{}} view={first.entryNode} onOpen={() => {}} />,
    );
    expect(large.match(/<button/g)).toHaveLength(first.nodes.length);
    expect(large.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it("tells every state of a step by shape or fill, not by color alone", () => {
    const css = readFileSync(new URL("../src/cartography/marks.css", import.meta.url), "utf8");
    expect(renderToStaticMarkup(<StepSign kind="action" state="active" />)).toContain("halo");
    expect(css).toMatch(/\[data-state=skipped\] \{[^}]*stroke-dasharray/);
    expect(css).toMatch(/\[data-state=done\] \{[^}]*fill: var\(--route\)/);
  });
});
