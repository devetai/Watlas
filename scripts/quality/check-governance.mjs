import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const required = [
  'AGENTS.md','README.md','docs/product/PRD.md','docs/product/MVP_SCOPE.md',
  'docs/architecture/ARCHITECTURE.md','docs/architecture/MODULE_BOUNDARIES.md',
  'docs/specifications/WORKFLOW_ENGINE.md','docs/specifications/CONTENT_PIPELINE.md',
  'docs/design/DESIGN_SYSTEM.md','docs/development/QUALITY_GATES.md',
  'docs/delivery/CURRENT.md','docs/delivery/ROADMAP.md','docs/delivery/phases/g0.md',
  'docs/delivery/phases/phase-00.md','docs/delivery/tasks/WTL-G0-001.md',
  'docs/delivery/templates/TASK.md','docs/delivery/templates/ADR.md','docs/delivery/templates/REPORT.md'
];
const errors = [];
for (const x of required) if (!existsSync(resolve(root,x))) errors.push('missing '+x);
function walk(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const path = resolve(dir,entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.md')) {
      for (const match of readFileSync(path,'utf8').matchAll(/\]\(([^)]+\.md)\)/g)) {
        if (!existsSync(resolve(dirname(path),match[1]))) errors.push('broken link: '+path+' -> '+match[1]);
      }
    }
  }
}
walk(resolve(root,'docs'));
const sibling = resolve(root,'../watlas-workflows');
if (existsSync(sibling) || process.argv.includes('--require-peer')) {
  for (const x of ['README.md','AGENTS.md','CONTRIBUTING.md','.git']) {
    if (!existsSync(resolve(sibling,x))) errors.push('missing companion '+x);
  }
} else console.log('Peer repository not checked (standalone private checkout).');
if (errors.length) { console.error(errors.join('\n')); process.exitCode=1; }
else console.log('Governance check passed: required docs, Markdown links and peer repository separation where applicable.');
