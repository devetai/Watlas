import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { findSecrets, isForbiddenName, scanRepository } from "./secret-scan.mjs";

// Assembled at run time, so that this file itself holds nothing that looks real.
const x = (length, alphabet = "aB3dE5fG7h") => alphabet.repeat(Math.ceil(length / alphabet.length)).slice(0, length);
const samples = {
  "private key": `-----BEGIN ${"RSA"} PRIVATE KEY-----`,
  "GitHub token": `ghp_${x(36)}`,
  "npm token": `npm_${x(36)}`,
  "AWS access key": `AKIA${x(16, "A2B3C4D5")}`,
  "Google API key": `AIza${x(35)}`,
  "Slack token": `xoxb-${x(20)}`,
  "Stripe live key": `sk_live_${x(24)}`,
  "AI provider key": `sk-ant-${x(30)}`,
  "Vercel token": `vcp_${x(30)}`,
  "JSON Web Token": `eyJ${x(12)}.eyJ${x(12)}.${x(12)}`,
  "password in a URL": `postgres://admin:${x(12)}@db.example.com/main`,
  "assigned credential": `VERCEL_TOKEN=${x(24)}`
};

test("each kind of credential is found, and ordinary text is not", () => {
  for (const [kind, sample] of Object.entries(samples)) {
    assert.ok(findSecrets(`first line\n${sample}`).some(found => found.kind === kind && found.line === 2), kind);
  }
  const v = x(24);
  for (const text of [`{"VERCEL_TOKEN": "${v}"}`, `VERCEL_TOKEN=${v};`, `const apiKey = "${v}";`, `password: ${v}`, `vercel --token=${v}`]) {
    assert.deepEqual(findSecrets(text), [{ kind: "assigned credential", line: 1 }], text.replace(v, "…"));
  }
  for (const text of ["integrity: sha512-abc", "https://example.com/path@latest", "GH_TOKEN: $" + "{{ github.token }}", "const TOKEN = readToken();", "token: someFunctionWithAVeryLongName;",
    "WATLAS_SITE_URL=https://example.com", "task-force-of-people-and-things-that-are-long"]) assert.deepEqual(findSecrets(text), [], text);
  for (const path of [".env", "apps/web/.env.local", "id_rsa", "certs/site.pem", "apps/web/.vercel/project.json"]) assert.ok(isForbiddenName(path), path);
  for (const path of [".env.example", "docs/environment.md", "scripts/key.mjs"]) assert.ok(!isForbiddenName(path), path);
});

test("a credential removed in a later commit is still found, without printing it", async () => {
  const root = await mkdtemp(join(tmpdir(), "watlas-secret-scan-"));
  const git = (...args) => execFileSync("git", ["-C", root, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args],
    { encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" } });
  try {
    git("init", "-q");
    await writeFile(join(root, "notes.txt"), `token ${samples["GitHub token"]}\n`);
    git("add", "."); git("commit", "-qm", "one");
    await writeFile(join(root, "notes.txt"), "clean\n");
    git("add", "."); git("commit", "-qm", "two");
    const { files, findings } = scanRepository(root);
    assert.equal(files, 2);
    assert.deepEqual(findings.map(({ kind, path, line }) => ({ kind, path, line })), [{ kind: "GitHub token", path: "notes.txt", line: 1 }]);
    assert.ok(!JSON.stringify(findings).includes(samples["GitHub token"]));
  } finally { await rm(root, { recursive: true, force: true }); }
});
