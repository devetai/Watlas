import { readdirSync, readFileSync } from "node:fs";
import { resolve, relative, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const modules = new Map([
  ["@watlas/contracts", { path: "packages/contracts", deps: [], buildOnly: true }],
  ["@watlas/content-pipeline", { path: "packages/content-pipeline", deps: ["@watlas/contracts", "@watlas/search"], buildOnly: true }],
  ["@watlas/design-system", { path: "packages/design-system", deps: [] }],
  ["@watlas/workflow-core", { path: "packages/workflow-core", deps: ["@watlas/contracts"], pure: true }],
  ["@watlas/diagram", { path: "packages/diagram", deps: ["@watlas/contracts", "@watlas/design-system", "@watlas/workflow-core"] }],
  ["@watlas/search", { path: "packages/search", deps: ["@watlas/contracts"] }],
  ["@watlas/web", { path: "apps/web", deps: ["@watlas/contracts", "@watlas/content-pipeline", "@watlas/design-system", "@watlas/workflow-core", "@watlas/diagram", "@watlas/search"] }],
]);
const issues = [];
const within = (path, dir) => path === dir || path.startsWith(dir + sep);

function checkImport(file, owner, specifier, typeOnly) {
  const internal = [...modules.keys()].find(name => specifier === name || specifier.startsWith(name + "/"));
  if (internal) {
    if (!owner.deps.includes(internal)) issues.push(`${file}: undeclared internal dependency ${specifier}`);
    const target = modules.get(internal);
    const pkg = JSON.parse(readFileSync(resolve(root, target.path, "package.json"), "utf8"));
    const subpath = specifier === internal ? "." : "." + specifier.slice(internal.length);
    if (typeof pkg.exports === "string" ? subpath !== "." : !Object.hasOwn(pkg.exports ?? {}, subpath)) {
      issues.push(`${file}: private package import ${specifier}`);
    }
    if (!owner.buildOnly && target.buildOnly && !typeOnly) {
      issues.push(`${file}: build-only package cannot be imported at runtime ${specifier}`);
    }
  } else if (owner.pure && !specifier.startsWith(".") && !typeOnly && !file.includes(`${sep}tests${sep}`)) {
    issues.push(`${file}: workflow-core must not import runtime dependencies (${specifier})`);
  } else if (specifier.startsWith("@watlas/")) {
    issues.push(`${file}: unknown package ${specifier}`);
  } else if (specifier.startsWith(".")) {
    const target = resolve(dirname(file), specifier);
    if (!within(target, resolve(owner.path))) {
      // Generated data is the sole app-to-pipeline artifact. Contract/pipeline tests can use fixture files via filesystem IO.
      if (!(resolve(file) === resolve("apps/web/src/catalog.ts") && target === resolve("generated/catalog.json"))) {
        issues.push(`${file}: relative import escapes package boundary ${specifier}`);
      }
    }
  }
}

function scan(file, owner, contents) {
  const sf = ts.createSourceFile(file.endsWith(".astro") ? "frontmatter.ts" : file, contents, ts.ScriptTarget.Latest, true);
  function visit(node) {
    let specifier;
    let typeOnly = false;
    if (ts.isImportDeclaration(node)) {
      specifier = node.moduleSpecifier;
      const clause = node.importClause;
      typeOnly = Boolean(clause?.isTypeOnly || (!clause?.name && clause?.namedBindings &&
        ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.length &&
        clause.namedBindings.elements.every(el => el.isTypeOnly)));
    } else if (ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
      typeOnly = node.isTypeOnly;
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      specifier = node.arguments[0];
      if (!specifier || !ts.isStringLiteralLike(specifier)) issues.push(`${file}: non-literal module loading`);
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      specifier = node.moduleReference.expression;
      typeOnly = node.isTypeOnly;
    }
    if (specifier && ts.isStringLiteralLike(specifier)) checkImport(file, owner, specifier.text, typeOnly);
    ts.forEachChild(node, visit);
  }
  visit(sf);
}

function walk(dir, owner) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".astro", "test-results"].includes(entry.name)) continue;
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(path, owner);
    else if (/\.(?:[cm]?tsx?|[cm]?jsx?|astro)$/.test(entry.name)) {
      const file = relative(root, path);
      const source = readFileSync(path, "utf8");
      if (file.endsWith(".astro")) {
        const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (frontmatter) scan(file, owner, frontmatter[1]);
        for (const script of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) scan(file, owner, script[1]);
      } else scan(file, owner, source);
    }
  }
}

process.chdir(root);
for (const [name, owner] of modules) {
  const pkg = JSON.parse(readFileSync(resolve(root, owner.path, "package.json"), "utf8"));
  if (pkg.name !== name) issues.push(`${owner.path}: package name mismatch`);
  const declared = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
  for (const dependency of Object.keys(declared)) {
    if (dependency.startsWith("@watlas/") && (!owner.deps.includes(dependency) || declared[dependency] !== "workspace:*")) {
      issues.push(`${owner.path}: invalid workspace dependency ${dependency}`);
    }
  }
  walk(resolve(root, owner.path), { ...owner, path: owner.path });
}
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else console.log("Package boundary check passed.");
