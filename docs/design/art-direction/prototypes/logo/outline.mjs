// Turns a short word into SVG outlines from the fonts of the prototypes. Reads variable weights too.
// fontkitten comes with Astro in this repository; nothing is installed for this script.
import { readFileSync, readdirSync } from "node:fs";
const store = new URL("../../../../../node_modules/.pnpm/", import.meta.url);
const kit = readdirSync(store).find(name => name.startsWith("fontkitten@"));
const { create } = await import(new URL(`${kit}/node_modules/fontkitten/dist/index.js`, store).href);
const fonts = new URL("../shared/fonts/", import.meta.url);

/** fontkitten cannot vary a WOFF2 font, so the letters that are needed are rewritten as a plain TrueType font first. */
function plain(font, ids) {
  font.glyphForCodePoint(97).path;
  const tables = {}, count = font.maxp.numGlyphs, bytes = Buffer.from(font.stream.buffer.buffer ?? font.stream.buffer);
  for (const tag of ["head", "maxp", "cmap", "hhea", "OS/2", "name", "post", "HVAR", "fvar", "avar", "gvar"]) {
    const entry = font.directory.tables[tag];
    if (entry) tables[tag] = Buffer.from(bytes.subarray(entry.offset, entry.offset + entry.length));
  }
  tables.head.writeInt16BE(1, 50); // long offsets
  tables.hhea.writeUInt16BE(count, 34);
  tables.hmtx = Buffer.alloc(count * 4); tables.loca = Buffer.alloc((count + 1) * 4);
  const glyphs = []; let at = 0;
  for (let id = 0; id < count; id++) {
    const points = ids.has(id) ? font._transformedGlyphs[id].points : null;
    tables.loca.writeUInt32BE(at, id * 4);
    if (!points) continue;
    const ends = points.flatMap((point, i) => point.endContour ? [i] : []), xs = points.map(p => p.x), ys = points.map(p => p.y);
    tables.hmtx.writeUInt16BE(font.getGlyph(id).advanceWidth, id * 4); tables.hmtx.writeInt16BE(Math.min(...xs), id * 4 + 2);
    const out = [], short = value => out.push(value >> 8 & 255, value & 255);
    [ends.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), ...ends, 0].forEach(short);
    points.forEach(point => out.push(point.onCurve ? 1 : 0));
    xs.forEach((x, i) => short(x - (xs[i - 1] ?? 0))); ys.forEach((y, i) => short(y - (ys[i - 1] ?? 0)));
    while (out.length % 4) out.push(0);
    glyphs.push(Buffer.from(out)); at += out.length;
  }
  tables.loca.writeUInt32BE(at, count * 4); tables.glyf = Buffer.concat(glyphs);
  const tags = Object.keys(tables).sort(), head = Buffer.alloc(12 + tags.length * 16), parts = [head]; let offset = head.length;
  head.writeUInt32BE(0x00010000, 0); head.writeUInt16BE(tags.length, 4);
  tags.forEach((tag, i) => {
    const size = tables[tag].length, padded = Buffer.alloc(Math.ceil(size / 4) * 4), row = 12 + i * 16;
    tables[tag].copy(padded); head.write(tag, row, "latin1"); head.writeUInt32BE(offset, row + 8); head.writeUInt32BE(size, row + 12);
    parts.push(padded); offset += padded.length;
  });
  return create(Buffer.concat(parts));
}

/** Path data at 1000 units to the em, baseline at y = 0. Kerning is set by hand: { "wa": -10 }. */
export function outline(text, file, { weight, track = 0, kern = {} } = {}) {
  let font = create(readFileSync(new URL(file, fonts)));
  if (weight) font = plain(font, new Set([...text].map(letter => font.glyphForCodePoint(letter.codePointAt(0)).id))).getVariation({ wght: weight });
  const scale = 1000 / font.unitsPerEm, round = value => +value.toFixed(1), tops = {};
  let x = 0, d = "";
  [...text].forEach((letter, i) => {
    const glyph = font.glyphForCodePoint(letter.codePointAt(0));
    for (const { command, args } of glyph.path.commands) {
      d += { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[command];
      d += args.map((value, j) => j % 2 ? round(-value * scale) : round(value * scale + x)).join(" ");
    }
    tops[letter] = round(glyph.path.bbox.maxY * scale);
    x += glyph.advanceWidth * scale + track + (kern[text.slice(i, i + 2)] ?? 0);
  });
  return { d, width: round(x - track), tops };
}
