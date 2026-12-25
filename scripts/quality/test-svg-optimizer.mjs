// Test-only compatibility guard for Astro's lazy SVG optimization path.
// No optimizer or fixture is added to application source or production output.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const expected = new Map([["svgo", "4.1.0"], ["css-select", "7.0.0"], ["css-what", "8.1.0"], ["domutils", "4.1.2"]]);
const expectedEdges = new Set(["astro>svgo", "svgo>css-select", "svgo>css-what", "css-select>css-what", "css-select>domutils"]);

function packageOf(moduleURL) {
  let dir = dirname(fileURLToPath(moduleURL));
  for (;;) {
    const manifestPath = join(dir, "package.json");
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      if (manifest.name && manifest.version) return manifest;
    }
    const parent = dirname(dir);
    assert.notEqual(parent, dir, `Unable to locate installed package for ${moduleURL}`);
    dir = parent;
  }
}

// Dist marker check is supplemental, not a proof about every possible minifier
// output. The stricter graph and config checks establish the exercised path.
const forbiddenSource = /["'](?:svgo|css-select|css-what|domutils)(?:\/[^"'\r\n]*)?["']/;
const forbiddenBundleMarkers = /Unknown builtin plugin|removeScriptElement has been renamed|Unknown pseudo-class|svgo\/(?:browser|dist\/)|["'](?:svgo|css-select|css-what|domutils)["']/;

function checkProductionBoundaries(workspaceURL) {
  const sourceDir = fileURLToPath(new URL("src/", workspaceURL));
  for (const name of readdirSync(sourceDir, { recursive: true, encoding: "utf8" })) {
    if (!/\.(?:[cm]?js|jsx|[cm]?ts|tsx|astro)$/.test(name)) continue;
    const source = readFileSync(join(sourceDir, name), "utf8");
    assert.doesNotMatch(source, forbiddenSource, `Build-only optimizer dependency imported by application source: ${name}`);
  }
  const distDir = fileURLToPath(new URL("dist/", workspaceURL));
  const scripts = readdirSync(distDir, { recursive: true, encoding: "utf8" }).filter(name => /\.[cm]?js$/.test(name));
  assert.ok(scripts.length > 0, "Expected browser output. Build the workspace before running the final optimizer check.");
  for (const name of scripts) {
    assert.doesNotMatch(readFileSync(join(distDir, name), "utf8"), forbiddenBundleMarkers, `SVGO/selector library marker in browser artifact: ${name}`);
  }
}

const workspaces = [{ label: "Platform", url: new URL("../../apps/web/", import.meta.url) }];
// Phase 0 is an isolated lockfile, and its node_modules/dist need not exist in a
// standalone platform checkout. Opt in only after its frozen install and build.
if (process.env.WATLAS_SVG_TEST_PHASE0 === "1") {
  workspaces.push({ label: "Phase 0", url: new URL("../../experiments/phase-0/", import.meta.url) });
}

for (const { label, url } of workspaces) test(`${label}: actual Astro SVG optimizer uses reviewed ESM dependencies and preserves selector semantics`, async () => {
  const webRequire = createRequire(new URL("package.json", url));
  // Resolve Astro from the consuming workspace, rather than installing/importing
  // another standalone copy of SVGO that could miss Astro's actual graph.
  const astroConfigURL = pathToFileURL(webRequire.resolve("astro/config")).href;
  assert.equal(packageOf(astroConfigURL).name, "astro");
  const traced = [];
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      const result = nextResolve(specifier, context);
      const name = specifier.split("/")[0];
      if (expected.has(name)) traced.push({ specifier, name, ...result, parentURL: context.parentURL });
      return result;
    },
  });
  try {
    const { svgoOptimizer } = await import(astroConfigURL);
    const basic = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><!-- test-only --><rect x="0" y="0" width="24" height="24" fill="#ffffff"/></svg>';
    const defaultOutput = await svgoOptimizer().optimize(basic, "watlas-test-default.svg");
    assert.match(defaultOutput, /<svg\b[^>]*viewBox="0 0 24 24"/);
    assert.match(defaultOutput, /<path\b[^>]*fill="#fff"[^>]*d="M0 0h24v24H0z"/);
    assert.doesNotMatch(defaultOutput, /<!--|<rect\b/);
    assert.ok(defaultOutput.length < basic.length);

    // ID, class, attribute, child/sibling combinators and structural/negation
    // pseudo-classes: assert actual inline style results, including a nonmatch.
    const selectors = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>#target { opacity: .5; } g > rect:first-child:not(.excluded) { fill: red; } [data-role="detail"] { stroke: blue; } .accent + circle { fill: green; }</style><g id="target"><rect class="accent" x="1" y="1" width="8" height="8"/><circle data-role="detail" cx="12" cy="12" r="3"/><rect class="excluded" x="16" y="16" width="4" height="4"/></g></svg>';
    const selectorOutput = await svgoOptimizer({ plugins: ["inlineStyles"] }).optimize(selectors, "watlas-test-selectors.svg");
    assert.doesNotMatch(selectorOutput, /<style\b/);
    assert.match(selectorOutput, /<g\b[^>]*style="opacity:\.5"/);
    const [selected, excluded] = selectorOutput.match(/<rect\b[^>]*\/>/g) ?? [];
    assert.match(selected ?? "", /style="fill:red"/);
    assert.match(excluded ?? "", /class="excluded"/);
    assert.doesNotMatch(excluded ?? "", /style=/);
    const circle = selectorOutput.match(/<circle\b[^>]*\/>/)?.[0] ?? "";
    assert.match(circle, /style="(?:stroke:blue;fill:green|fill:green;stroke:blue)"/);

    // SVGO's direct css-what consumer must remove redundant language attributes,
    // but preserve an attribute used by a selector and a fallback with no lang.
    const xml = '<svg xmlns="http://www.w3.org/2000/svg" lang="en" xml:lang="en"><g lang="vi" xml:lang="vi"><rect width="10" height="10"/></g><g xml:lang="fr"><circle r="2"/></g></svg>';
    const deprecated = svgoOptimizer({ plugins: ["removeDeprecatedAttrs"] });
    const deprecatedOutput = await deprecated.optimize(xml, "watlas-test-deprecated.svg");
    assert.doesNotMatch(deprecatedOutput, /xml:lang="(?:en|vi)"/);
    assert.match(deprecatedOutput, /\blang="vi"/);
    assert.match(deprecatedOutput, /xml:lang="fr"/);
    const protectedXml = xml.replace("<g lang=", '<style>[xml\\:lang="vi"] { fill: red; }</style><g lang=');
    const protectedOutput = await deprecated.optimize(protectedXml, "watlas-test-protected-attr.svg");
    assert.match(protectedOutput, /xml:lang="vi"/);

    // The actual ESM import graph is captured from the running Node resolver.
    // The SVGO browser distribution embeds code outside the audit/override graph.
    // Its CommonJS entry also lies outside Watlas's supported ESM path.
    // Reject both entrypoints explicitly rather than assuming audit = coverage.
    const seen = new Set();
    for (const edge of traced) {
      assert.equal(edge.specifier, edge.name, "Unexpected dependency subpath/bundled entrypoint");
      const parent = packageOf(edge.parentURL);
      const resolved = packageOf(edge.url);
      assert.equal(resolved.name, edge.name);
      assert.equal(resolved.version, expected.get(edge.name), `Unexpected ${edge.name} loaded from ${parent.name}`);
      assert.equal(edge.format, "module", `Expected ESM loader for ${edge.name}`);
      if (edge.name === "svgo") assert.ok(edge.url.endsWith("/lib/svgo-node.js"), `Unexpected SVGO runtime entrypoint: ${edge.url}`);
      seen.add(`${parent.name}>${edge.name}`);
    }
    assert.deepEqual(seen, expectedEdges);
    assert.equal((await import(new URL("astro.config.mjs", url))).default.experimental?.svgOptimizer, undefined, "Production SVG optimization remains disabled");
    checkProductionBoundaries(url);
    console.log(`${label} verified actual SVG ESM graph and static source/bundle boundary:`, [...expected].map(([name, version]) => `${name}@${version}`).join(", "));
  } finally {
    hook.deregister();
  }
});
