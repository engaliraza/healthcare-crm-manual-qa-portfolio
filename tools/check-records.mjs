// Checks that requirements, test cases, defects, runs, evidence and published documents fit together. It reads the sources directly.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { REQUIREMENTS, STORIES } from '../qa/data/requirements.mjs';
import { REGRESSION_SETS, SCENARIOS, TEST_CASES } from '../qa/data/test-cases.mjs';
import { DEFECTS } from '../qa/data/defects.mjs';
import { SESSIONS } from '../qa/data/exploratory.mjs';
import { RUNS, SUPERSEDED } from '../qa/data/runs.mjs';

const ROOT = resolve(import.meta.dirname, '..'); const read = (f) => readFileSync(resolve(ROOT, f), 'utf8'); const json = (f) => JSON.parse(read(f));
const bad = []; let ok = 0; const must = (condition, text) => { if (condition) ok++; else bad.push(text); };
const unique = (list, name) => must(new Set(list).size === list.length, `${name}: an identifier exists twice`);
const reqs = new Set(REQUIREMENTS.map((r) => r.id)); const ids = new Set(TEST_CASES.map((c) => c.id)); const defects = new Set(DEFECTS.map((d) => d.id));
unique(REQUIREMENTS.map((r) => r.id), 'Requirements'); unique(TEST_CASES.map((c) => c.id), 'Test cases'); unique(DEFECTS.map((d) => d.id), 'Defects');
// Requirements and cases
for (const r of REQUIREMENTS) must(TEST_CASES.some((c) => c.reqs.includes(r.id)), `${r.id} has no test case`);
for (const c of TEST_CASES) {
  for (const f of ['title', 'module', 'priority', 'type', 'technique', 'role', 'objective', 'pre', 'data']) must(Boolean(c[f]), `${c.id}: ${f} is empty`);
  must(c.reqs.length > 0 && c.reqs.every((r) => reqs.has(r)), `${c.id}: unknown requirement`); must(Boolean(SCENARIOS[c.scenario]), `${c.id}: unknown scenario`);
  must(c.steps.length > 0 && c.expected.length > 0, `${c.id}: steps or expected results are missing`);
}
for (const [set, list] of Object.entries(REGRESSION_SETS)) must(list.every((id) => ids.has(id)), `Regression set ${set}: unknown case`);
for (const s of STORIES) must(s.reqs.every((r) => reqs.has(r)), `${s.id}: unknown requirement`);
// Runs
const human = TEST_CASES.filter((c) => c.plan === 'Human').map((c) => c.id); const last = json(`qa/results/${RUNS.at(-1).id}.json`).records;
for (const run of [...RUNS.map((r) => ({ ...r, file: `qa/results/${r.id}.json` })), ...SUPERSEDED.map((r) => ({ ...r, file: `qa/results/superseded/${r.id}.json` }))]) {
  const { records } = json(run.file); unique(records.map((r) => (run.id.startsWith('CI-') ? `${r.id} ${r.browser.split(' ')[0]}` : r.id)), run.id);
  for (const r of records) {
    must(ids.has(r.id), `${run.id}: unknown case ${r.id}`); must(['Passed', 'Failed', 'Blocked'].includes(r.status), `${run.id} ${r.id}: status ${r.status}`); must(r.actual.length > 0 || r.stopped, `${run.id} ${r.id}: nothing was observed`);
    must(r.status !== 'Passed' || (!r.differences.length && !r.stopped), `${run.id} ${r.id}: passed with a difference`); must(r.status !== 'Failed' || r.differences.length || r.stopped, `${run.id} ${r.id}: failed without a difference`);
    must(!/human|person|manual/i.test(r.method ?? ''), `${run.id} ${r.id}: claims a human execution`); must(!human.includes(r.id), `${run.id} ${r.id}: needs a person but has a record`); must(Number.isFinite(Date.parse(r.startedAt)), `${run.id} ${r.id}: no time`);
    const c = TEST_CASES.find((x) => x.id === r.id); must(!c || JSON.stringify(r.actual) !== JSON.stringify(c.expected), `${run.id} ${r.id}: actual result is a copy of the expected result`);
  }
}
for (const c of TEST_CASES) must(human.includes(c.id) || last.some((r) => r.id === c.id), `${c.id} has no record in the latest run`);
// Defects
const repro = json('qa/results/reproduction.json'); const evidence = json('evidence/index.json');
for (const d of DEFECTS) {
  const r = repro.find((x) => x.id === d.id); must(r && r.before.reproduced === 3 && r.before.attempts === 3, `${d.id}: not reproduced three times`); must(r && r.after.reproduced === false, `${d.id}: still visible after the correction`);
  must([...d.cases, ...d.regression].every((id) => ids.has(id)), `${d.id}: unknown case`); must(d.reqs.every((id) => reqs.has(id)), `${d.id}: unknown requirement`);
  for (const k of ['Defect', 'Corrected']) must(evidence.some((e) => e.defect === d.id && e.kind === k), `${d.id}: no picture (${k})`);
}
for (const s of SESSIONS) { must(s.defects.every((id) => defects.has(id)), `${s.id}: unknown defect`); must(/AI/.test(s.method), `${s.id}: the method does not name the AI assistance`); }
// Evidence
unique(evidence.map((e) => e.id), 'Evidence');
for (const e of evidence) { must(existsSync(resolve(ROOT, 'evidence', e.file)) && statSync(resolve(ROOT, 'evidence', e.file)).size > 100, `${e.id}: file is missing`); must(ids.has(e.case), `${e.id}: unknown case`); }
for (const d of ['defects', 'execution', 'exports']) for (const f of readdirSync(resolve(ROOT, 'evidence', d))) must(evidence.some((e) => e.file === `${d}/${f}`), `evidence/${d}/${f} is not in the index`);
// Published documents: they are created again and must not change.
if (process.env.CI) { execFileSync(process.execPath, ['tools/build-docs.mjs'], { cwd: ROOT }); const changed = execFileSync('git', ['status', '--porcelain', '--', 'README.md', 'docs', 'deliverables/csv'], { cwd: ROOT, encoding: 'utf8' }).trim(); must(!changed, `Published documents differ from the records:\n${changed}`); }
console.log(`${ok} checks passed, ${bad.length} failed. ${REQUIREMENTS.length} requirements, ${TEST_CASES.length} cases, ${DEFECTS.length} defects, ${RUNS.length} runs, ${evidence.length} evidence items.`);
if (bad.length) { console.log(bad.slice(0, 40).join('\n')); process.exit(1); }
