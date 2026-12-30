// Build step: the licenses of the packages inside the browser scripts require their
// notice to travel with every copy, and minification drops it. This writes one text
// file from the modules that were really bundled. A package without a text fails the
// build. It is about the work of others and grants no license for Watlas itself.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

export const NOTICES = "third-party-notices.txt";

const MIT = holder => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

/** Packages that name their license and holder in the source but ship no license file. */
const withoutFile = { "react-compiler-runtime": MIT("Meta Platforms, Inc. and affiliates.") };

/** Added to the output by the bundler from its own copy, so no package directory names it. */
const embedded = [{ name: "@babel/helpers", version: "(helpers inserted by the bundler)", license: "MIT", text: MIT("2014-present Sebastian McKenzie and other contributors") }];

/** Fonts of the design system. The license must travel with the files; that we have cut them is noted. IBM Plex Mono joins
 * when a page with code moves to the new design: until then no page sends it. */
const fontFolder = new URL("../../packages/design-system/src/foundations/fonts/", import.meta.url);
export const fonts = [["Newsreader", "newsreader", "cut to the letters of this site"], ["Be Vietnam Pro", "be-vietnam-pro", "cut to the letters of this site"]]
  .map(([name, file, version]) => ({ name, version: `(font, ${version})`, license: "OFL-1.1", text: readFileSync(new URL(`OFL-${file}.txt`, fontFolder), "utf8").replaceAll("\r\n", "\n").trim() }));

/** Packages that arrive inside the published file of another one. Check on every upgrade: the module list cannot see them. */
const inside = { "@dagrejs/dagre": ["@dagrejs/graphlib"] };

/** The package that a bundled module belongs to, or undefined for our own code. */
export function packageDirectory(module) {
  const path = module.replace(/^\0/, "").replace(/\?.*$/, "").replaceAll("\\", "/");
  return /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1];
}

export function readNotice(directory) {
  const { name, version, license } = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
  const file = readdirSync(directory).find(entry => /^(?:licen[cs]e|copying)(?:\.(?:md|txt))?$/i.test(entry));
  // The license file of a large tool also lists what the tool itself contains. That part
  // starts after the tool's own text and is not in our scripts.
  const text = file ? readFileSync(join(directory, file), "utf8").replaceAll("\r\n", "\n").split(/\n#+ (?:Licenses of bundled|Bundled|Third[- ]party)/i)[0] : withoutFile[name];
  if (!text?.trim() || !license) throw new Error(`${name} ${version} is in the browser scripts but has no license text. See docs/community/IP_AUDIT.md`);
  return { name, version, license, text: text.trim() };
}

const rule = "=".repeat(80);
const oflStart = "This license is copied below, and is also available with a FAQ at:";

/** Every package with its license. A text that several packages share word for word stands once, under all their names. The Open Font License
 * follows the copyright lines of all fonts, as the license allows for one document with several notices. */
export function writeNotices(notices) {
  const byName = [...new Map(notices.map(notice => [`${notice.name} ${notice.version}`, notice])).values()].sort((a, b) => a.name < b.name ? -1 : 1);
  const texts = new Map();
  let ofl = "";
  for (const { name, version, license, text } of byName) {
    const cut = license === "OFL-1.1" ? text.indexOf(oflStart) : -1;
    if (license === "OFL-1.1" && cut < 0) throw new Error(`${name}: the text of the Open Font License has another form`);
    const own = cut < 0 ? text : `${text.slice(0, cut).trim()}\nIts text stands at the end of this file.`;
    if (cut >= 0) ofl = text.slice(cut);
    texts.set(own, [...(texts.get(own) ?? []), `${name} ${version} (${license})`]);
  }
  return `Third-party software in the Watlas website

The scripts, styles and fonts of this website contain the software listed below, each under its own license.
This file covers only that software. It grants no license for Watlas or its content.

${[...texts].map(([text, names]) => `${rule}\n${names.join("\n")}\n${rule}\n\n${text}\n`).join("\n")}${ofl && `\n${rule}\nSIL Open Font License, for the fonts above\n${rule}\n\n${ofl}\n`}`;
}

/** The installed directory of a package, as the package in `from` sees it. */
function find(name, from) {
  for (const base of createRequire(join(from, "package.json")).resolve.paths(name) ?? []) if (existsSync(join(base, name, "package.json"))) return join(base, name);
  throw new Error(`Cannot find ${name}`);
}

/** Tools that add small parts of themselves to the output, found from the package that uses them. */
function toolDirectories(root) {
  const astro = find("astro", root);
  const vite = find("vite", dirname(readRealPackage(astro)));
  return [astro, vite, find("rolldown", dirname(readRealPackage(vite)))];
}
const readRealPackage = directory => createRequire(join(directory, "package.json")).resolve("./package.json");

export default function thirdPartyNotices() {
  let root = "";
  return {
    name: "watlas-third-party-notices",
    configResolved(config) { root = config.root; },
    // The file exists after a build only. Say so instead of a broken link in the preview.
    configureServer(server) {
      server.middlewares.use(`/${NOTICES}`, (_, response) => response.setHeader("content-type", "text/plain; charset=utf-8").end("Written by the production build: pnpm build\n"));
    },
    generateBundle(_, bundle) {
      if (this.environment?.name !== "client") return;
      const modules = Object.values(bundle).flatMap(chunk => chunk.type === "chunk" ? Object.keys(chunk.modules) : []);
      const directories = new Set(modules.map(packageDirectory).filter(Boolean));
      if (!directories.size) throw new Error("No third-party module found: the notices would be empty");
      for (const directory of [...directories]) for (const [outer, names] of Object.entries(inside)) {
        if (directory.endsWith(`/node_modules/${outer}`)) for (const name of names) directories.add(find(name, directory));
      }
      this.emitFile({ type: "asset", fileName: NOTICES, source: writeNotices([...[...directories, ...toolDirectories(root)].map(readNotice), ...embedded, ...fonts]) });
    }
  };
}
