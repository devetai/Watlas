import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mirrors, toPeer, peerFiles } from '../content/mirrors.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const required = [
  'AGENTS.md','README.md','docs/product/PRD.md','docs/product/MVP_SCOPE.md',
  'docs/architecture/ARCHITECTURE.md','docs/architecture/MODULE_BOUNDARIES.md',
  'docs/specifications/WORKFLOW_ENGINE.md','docs/specifications/CONTENT_PIPELINE.md',
  'docs/specifications/PROGRESS_STORAGE.md','docs/specifications/SEARCH.md',
  'docs/design/DESIGN_SYSTEM.md','docs/design/WORKFLOW_UX.md','docs/design/ACCESSIBILITY.md',
  'docs/development/AGENT_WORKFLOW.md','docs/development/CONVENTIONS.md','docs/development/TESTING_STRATEGY.md',
  'docs/development/OPEN_DECISIONS.md','docs/development/QUALITY_GATES.md','docs/decisions/README.md','docs/decisions/ADR-012-svg-security-bridge.md',
  'docs/delivery/CURRENT.md','docs/delivery/ROADMAP.md','docs/delivery/phases/g0.md',
  'docs/delivery/phases/phase-00.md','docs/delivery/tasks/WTL-G0-001.md',
  'docs/delivery/tasks/WTL-P00-001.md','docs/delivery/tasks/WTL-P00-002.md',
  'docs/delivery/tasks/WTL-P00-003.md','docs/delivery/tasks/WTL-P00-004.md',
  'docs/delivery/reports/G0.md','docs/delivery/reports/PHASE-00.md','docs/delivery/reports/REVIEW-PR-001.md',
  'docs/delivery/phases/phase-01.md','docs/delivery/tasks/WTL-P01-001.md','docs/delivery/tasks/WTL-P01-002.md','docs/delivery/tasks/WTL-P01-003.md','docs/delivery/tasks/WTL-P01-004.md','docs/delivery/reports/PHASE-01.md',
  'docs/delivery/phases/phase-02.md','docs/delivery/tasks/WTL-P02-001.md','docs/delivery/tasks/WTL-P02-002.md','docs/delivery/tasks/WTL-P02-003.md','docs/delivery/tasks/WTL-P02-004.md','docs/delivery/reports/PHASE-02.md',
  'docs/delivery/phases/phase-03.md','docs/delivery/tasks/WTL-P03-001.md','docs/delivery/tasks/WTL-P03-002.md','docs/delivery/tasks/WTL-P03-003.md','docs/delivery/tasks/WTL-P03-004.md','docs/delivery/reports/PHASE-03.md',
  'docs/delivery/phases/phase-04.md','docs/delivery/tasks/WTL-P04-001.md','docs/delivery/tasks/WTL-P04-002.md','docs/delivery/tasks/WTL-P04-003.md','docs/delivery/tasks/WTL-P04-004.md','docs/delivery/reports/PHASE-04.md',
  'docs/development/RELEASE_RUNBOOK.md','docs/delivery/phases/phase-05.md','docs/delivery/tasks/WTL-P05-001.md','docs/delivery/tasks/WTL-P05-002.md','docs/delivery/tasks/WTL-P05-003.md','docs/delivery/tasks/WTL-P05-004.md','docs/delivery/reports/PHASE-05.md',
  'docs/delivery/phases/phase-06.md','docs/delivery/tasks/WTL-P06-001.md','docs/delivery/tasks/WTL-P06-002.md','docs/delivery/tasks/WTL-P06-003.md','docs/delivery/reports/PHASE-06.md',
  'docs/delivery/phases/phase-07.md','docs/delivery/tasks/WTL-P07-001.md','docs/delivery/tasks/WTL-P07-002.md','docs/delivery/tasks/WTL-P07-003.md','docs/delivery/tasks/WTL-P07-004.md','docs/delivery/reports/PHASE-07.md',
  'docs/development/VERCEL_STAGING.md','docs/development/INCIDENT_RUNBOOK.md','docs/development/OPERATIONS.md','docs/decisions/ADR-018-known-good-releases.md','docs/delivery/phases/phase-08.md','docs/delivery/tasks/WTL-P08-001.md','docs/delivery/tasks/WTL-P08-002.md','docs/delivery/tasks/WTL-P08-003.md','docs/delivery/tasks/WTL-P08-004.md','docs/delivery/reports/PHASE-08.md',
  'CONTRIBUTING.md','CODE_OF_CONDUCT.md','docs/content/ADDING_WORKFLOWS.md','docs/community/WORKFLOW_AUTHORING.md','docs/community/CONTRIBUTION_PIPELINE.md','docs/community/REVIEW_CHECKLIST.md','docs/community/GOVERNANCE.md',
  'docs/community/LICENSING_PROPOSAL.md','docs/community/IP_AUDIT.md','docs/community/COMPANION_PUBLICATION.md','docs/decisions/ADR-020-contribution-gates.md',
  'docs/decisions/ADR-021-languages.md','docs/content/TRANSLATION_GUIDE.md','docs/delivery/phases/phase-18.md',
  'docs/delivery/templates/TASK.md','docs/delivery/templates/ADR.md','docs/delivery/templates/REPORT.md'
];
const errors = [];
for (const x of required) if (!existsSync(resolve(root,x))) errors.push('missing '+x);
function checkLinks(path) {
  if (!existsSync(path)) return;
  for (const match of readFileSync(path,'utf8').matchAll(/\]\(([^)]+\.md)\)/g)) {
    if (/^https?:/.test(match[1])) continue;
    if (!existsSync(resolve(dirname(path),match[1]))) errors.push('broken link: '+path+' -> '+match[1]);
  }
}
function walk(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const path = resolve(dir,entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.md')) checkLinks(path);
  }
}
walk(resolve(root,'docs'));
for (const x of ['AGENTS.md','README.md','CONTRIBUTING.md','CODE_OF_CONDUCT.md']) checkLinks(resolve(root,x));
const sibling = resolve(root,'../watlas-workflows');
if (existsSync(sibling) || process.argv.includes('--require-peer')) {
  for (const x of [...peerFiles,'schemas/workflow.v1.schema.json','.git']) {
    if (!existsSync(resolve(sibling,x))) errors.push('missing companion '+x);
  }
  for (const { peer, local, substitutions, later } of mirrors) {
    const a = resolve(sibling,peer), b = resolve(root,local);
    if (later && !existsSync(a)) continue; // the companion may not have taken the newer files yet
    if (!existsSync(a) || !existsSync(b)) { errors.push(`missing validator mirror ${peer}`); continue; }
    if (readFileSync(a,'utf8') !== toPeer(readFileSync(b,'utf8'), substitutions)) errors.push(`companion validator differs: ${peer}`);
  }
  const peerSchema = resolve(sibling,'schemas/workflow.v1.schema.json');
  const localSchema = resolve(root,'packages/contracts/src/workflow.v1.schema.json');
  if (existsSync(peerSchema) && existsSync(localSchema) && !readFileSync(peerSchema).equals(readFileSync(localSchema))) {
    errors.push('companion schema differs from platform snapshot');
  }
} else console.log('Peer repository not checked (standalone checkout).');
if (errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
else console.log('Governance check passed: required docs, Markdown links and peer repository separation where applicable.');
