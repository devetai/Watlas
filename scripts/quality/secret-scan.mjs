// Look for credentials in every tracked file and in every version that Git still
// holds. This repository is public: a secret in an old commit is just as exposed.
// A finding names its kind and place, never the value.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const kinds = [
  ["private key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{60,255})\b/],
  ["npm token", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["AWS access key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ["Google API key", /\bAIza[A-Za-z0-9_-]{35}\b/],
  ["Slack token", /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/],
  ["Stripe live key", /\b[rs]k_live_[A-Za-z0-9]{20,}/],
  ["AI provider key", /\bsk-(?:ant-|proj-|or-|svcacct-)[A-Za-z0-9_-]{20,}/],
  ["Vercel token", /\bvc[acikpr]_[A-Za-z0-9]{24,}\b/],
  ["JSON Web Token", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["password in a URL", /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s/:@'"`<>${}]{1,64}:[^\s/@'"`<>${}]{6,128}@[a-z0-9.-]+/i],
  ["assigned credential", /(?:_authToken|\b[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY)[A-Z0-9_]*)["']?\s*[=:]\s*["']?[A-Za-z0-9+/_-]{24,}={0,2}(?:["'\s;,)}]|$)/],
  // Other spellings also name ordinary variables: only a value with a digit counts.
  ["assigned credential", /(?:secret|token|password|api[_-]?key|private[_-]?key)["']?\s*[=:]\s*["']?(?=[A-Za-z+/_-]*\d)[A-Za-z0-9+/_-]{24,}={0,2}(?:["'\s;,)}]|$)/i]
];
const forbiddenNames = /(?:^|\/)(?:\.env(?:\.(?!example$)[^/]*)?|id_(?:rsa|ed25519|ecdsa)|credentials\.json|[^/]+\.(?:pem|p12|pfx|jks|keystore)|\.vercel\/project\.json)$/;

/** Kinds of credential in one text, with the line they are on. */
export function findSecrets(text) {
  return text.split("\n").flatMap((line, index) =>
    [...new Set(kinds.flatMap(([kind, pattern]) => pattern.test(line) ? [kind] : []))].map(kind => ({ kind, line: index + 1 })));
}
export const isForbiddenName = path => forbiddenNames.test(path);

function git(root, args, input) {
  const result = spawnSync("git", ["-C", root, ...args], { input, maxBuffer: 1024 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.error?.message ?? result.stderr}`);
  return result.stdout;
}

/** Every blob reachable from any ref, plus what is staged now. */
export function scanRepository(root) {
  if (git(root, ["rev-parse", "--is-shallow-repository"]).toString().trim() !== "false") {
    throw new Error("The secret scan needs the whole history: this clone is shallow");
  }
  const paths = new Map();
  const add = (id, path) => { if (path && !paths.has(id)) paths.set(id, path); };
  for (const line of git(root, ["rev-list", "--objects", "--all", "HEAD"]).toString().split("\n")) add(line.slice(0, 40), line.slice(41));
  for (const entry of git(root, ["ls-files", "-s", "-z"]).toString().split("\0")) add(entry.slice(7, 47), entry.slice(entry.indexOf("\t") + 1));
  const findings = [...new Set(paths.values())].filter(isForbiddenName).map(path => ({ kind: "forbidden file", path }));

  const batch = git(root, ["cat-file", "--batch"], `${[...paths.keys()].join("\n")}\n`);
  let files = 0;
  for (let offset = 0; offset < batch.length;) {
    const end = batch.indexOf(10, offset);
    const [id, type, size] = batch.toString("latin1", offset, end).split(" ");
    if (!/^\d+$/.test(size ?? "")) throw new Error("Unexpected object while reading the history");
    const body = batch.subarray(end + 1, end + 1 + Number(size));
    offset = end + 2 + Number(size);
    if (type !== "blob") continue;
    files++;
    for (const finding of findSecrets(body.toString("latin1"))) findings.push({ ...finding, path: paths.get(id), object: id.slice(0, 10) });
  }
  const messages = git(root, ["log", "--all", "--format=%B"]).toString();
  for (const { kind } of findSecrets(messages)) findings.push({ kind, path: "a commit message" });
  return { files, findings };
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const { files, findings } = scanRepository(fileURLToPath(new URL("../../", import.meta.url)));
  for (const { kind, path, line, object } of findings) console.error(`${kind}: ${path}${line ? `:${line}` : ""}${object ? ` (object ${object})` : ""}`);
  if (findings.length) {
    console.error("Revoke the credential first, then follow docs/development/INCIDENT_RUNBOOK.md. Do not print it.");
    process.exitCode = 1;
  } else console.log(`Secret scan PASS (${files} file versions in the whole history, ${new Set(kinds.map(([kind]) => kind)).size} kinds of credential).`);
}
