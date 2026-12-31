// Build step: few style sheets. The bundler makes one for every group of parts that the same pages share, more than a dozen.
// A page gets two: that of its frame, which many pages share, and that of its area. Home and the page of a workflow
// are measured to the last byte and pack better as one. No rule is lost or added. ADR-025.
import { createHash } from "node:crypto";

const link = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="\/_astro\/([\w.-]+\.css)"[^>]*>/g;
const isFrame = name => /^(?:Page|Shell)\./.test(name);
/** Areas with one whole sheet: about 1,000 bytes less for a page, about 4,000 more for the site. */
const whole = new Set(["home", "workflows"]);
const isOld = names => names.some(name => name.startsWith("Shell."));

/** Pages of one kind, in every language: `vi/collections/x/index.html` and `en/collections/index.html` are "collections". */
export const areaOf = path => path.replaceAll("\\", "/").replace(/^[a-z]{2}\//, "").match(/^[\w-]+/)[0].replace(/^index$/, "home");

/**
 * One order for all pages of an area that keeps the order of each of them, because of two rules with equal weight the later one wins.
 * The bundler sometimes gives two pages opposite orders. Then the first page decides, always in the same way: parts must not depend on it.
 */
export function mergeOrders(orders) {
  const names = [...new Set(orders.flat())];
  const before = new Map(names.map(name => [name, new Set()]));
  for (const order of orders) order.forEach((name, i) => { for (const earlier of order.slice(0, i)) before.get(name).add(earlier); });
  const result = [];
  while (result.length < names.length) {
    const left = names.filter(name => !result.includes(name));
    result.push(left.find(name => [...before.get(name)].every(earlier => result.includes(earlier))) ?? left[0]);
  }
  return result;
}

/** Pages and sheets by name, in; the pages with new links and only the sheets they need, out. */
export function packStyles(pages, sheets) {
  const areas = new Map();
  for (const [path, html] of pages) {
    const names = [...html.matchAll(link)].map(([, name]) => name);
    for (const name of names) if (!sheets.has(name)) throw new Error(`Missing style sheet ${name} for ${path}`);
    if (!names.length) continue;
    if (names.filter(isFrame).length !== 1) throw new Error(`${path} needs exactly one frame: ${names.join(", ")}`);
    const area = areaOf(path);
    const known = areas.get(area) ?? areas.set(area, { frame: names.find(isFrame), before: [], after: [] }).get(area);
    if (!names.includes(known.frame)) throw new Error(`Pages of ${area} have two frames`);
    // In the new look the frame comes first, so that an area can change it. Old pages keep the order they had.
    const place = isOld(names) ? names.indexOf(known.frame) : -1;
    known.before.push(names.filter((name, i) => !isFrame(name) && i < place));
    known.after.push(names.filter((name, i) => !isFrame(name) && i > place));
  }
  const out = new Map();
  const write = (area, names) => {
    if (!names.length) return [];
    const css = names.map(name => sheets.get(name)).join("");
    if (names.length === 1 && isFrame(names[0])) { out.set(names[0], css); return names; }
    const name = `${area}.${createHash("sha256").update(css).digest("base64url").slice(0, 8)}.css`;
    out.set(name, css);
    return [name];
  };
  const ordered = [...areas].map(([area, { frame, before, after }]) => {
    const sides = { frame, before: mergeOrders(before), after: mergeOrders(after) };
    const both = sides.before.find(name => sides.after.includes(name));
    if (both) throw new Error(`${both} stands on both sides of the frame in ${area}`);
    return [area, sides];
  });
  const links = new Map(ordered.map(([area, { frame, before, after }]) => [area, whole.has(area) && !isOld([frame])
    ? write(area, [frame, ...after])
    : [...write(area, before), ...write(area, [frame]), ...write(area, after)]]));
  const packed = new Map([...pages].map(([path, html]) => {
    let first = true;
    return [path, html.replace(link, () => {
      if (!first) return "";
      first = false;
      return links.get(areaOf(path)).map(name => `<link rel="stylesheet" href="/_astro/${name}">`).join("");
    })];
  }));
  return { pages: packed, sheets: out };
}

/**
 * Short names for custom properties, the same in every sheet: they are a tenth of the packed size. A name that also stands in a script or
 * in the HTML keeps its form, and so do longer names that begin with it: a script may put those together. The names in the source do not change.
 */
export function shortenProperties(sheets, others) {
  const text = others.join("\n");
  if (/["'`]--(?:["'`]\s*\+|\$\{)/.test(text)) throw new Error("A script puts the name of a custom property together: shortenProperties cannot see it");
  const property = /(?<![\w-])--[A-Za-z][\w-]*/g;
  const known = [...new Set(text.match(property))].map(name => name.replace(/-+$/, ""));
  // Text inside quotation marks is not a name.
  const tokens = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|(?<![\w-])--[A-Za-z][\w-]*/g;
  const namesOf = css => (css.match(tokens) ?? []).filter(token => token.startsWith("--"));
  const kept = new Set([...known, ...[...sheets.values()].flatMap(namesOf).filter(name => known.some(start => name.startsWith(`${start}-`)))]);
  const uses = new Map();
  for (const css of sheets.values()) for (const name of namesOf(css)) if (!kept.has(name)) uses.set(name, (uses.get(name) ?? 0) + 1);
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const short = new Map();
  let next = 0;
  for (const [name] of [...uses].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))) {
    let candidate;
    do {
      candidate = `--${next >= 26 ? letters[Math.floor(next / 26) - 1] : ""}${letters[next % 26]}`;
      next += 1;
    } while (kept.has(candidate));
    if (next > 26 * 27) throw new Error("Too many custom properties for two letters");
    short.set(name, candidate);
  }
  return new Map([...sheets].map(([name, css]) => [name, css.replace(tokens, found => short.get(found) ?? found)]));
}
