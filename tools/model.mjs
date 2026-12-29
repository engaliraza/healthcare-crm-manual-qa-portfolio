// Joins requirements, test cases, execution records and defects. Every document and the workbook read from here,
// so all published figures come from the same records.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as R from '../qa/data/requirements.mjs';
import { TEST_CASES, SCENARIOS, REGRESSION_SETS } from '../qa/data/test-cases.mjs';
import { DEFECTS as REGISTER } from '../qa/data/defects.mjs';
import { SESSIONS } from '../qa/data/exploratory.mjs';
import { RUNS, SUPERSEDED } from '../qa/data/runs.mjs';

export const ROOT = resolve(import.meta.dirname, '..');
const read = (p) => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
export const EVIDENCE = existsSync(resolve(ROOT, 'evidence/index.json')) ? read('evidence/index.json') : [];

export const runs = RUNS.map((meta) => { const r = read(`qa/results/${meta.id}.json`); return { platform: 'Windows 11', ...meta, ...r, id: meta.id, title: meta.title, records: r.records.map((x) => ({ ...x, browser: x.browser.replace('-suite', '') })) }; });
export const superseded = SUPERSEDED.map((s) => { const { records } = read(`qa/results/superseded/${s.id}.json`); const n = (k) => records.filter((x) => x.status === k).length; return { ...s, records: records.length, passed: n('Passed'), failed: n('Failed'), blocked: n('Blocked') }; });
const known = new Set(readdirSync(resolve(ROOT, 'qa/results')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')));
for (const k of known) if (k !== 'reproduction' && !RUNS.some((r) => r.id === k)) throw new Error(`Run ${k} is not listed in runs.mjs`);

/** What was observed, plus the difference if there was one. */
const readable = (t) => t.replace(/\s+/g, ' ').replaceAll('[]', 'none').trim();
export const actualText = (r) => [...r.actual.map(readable), ...(r.stopped ? [`Execution stopped here. ${r.stopped}`] : [])].join('\n');
const FINAL = RUNS.at(-1).id;
export const finalRun = runs.at(-1);
/** The scripts record the method since run R5. Records of R1 to R4 get the method of the same case in the final run. This is stated in the documents. */
export const methodOf = (c, r) => (!r ? 'Not executed' : c.id === 'REG-02' ? 'Result of member cases' : r.status === 'Blocked' ? 'Not executed' : r.method ?? finalRun.records.find((x) => x.id === c.id)?.method ?? 'Automated browser execution');
/** Which defect made which record fail. WF-001 stopped many cases, so its records are found by the dialog that was on screen. */
const first = runs[0]; const faultRun = runs.find((r) => r.phase.startsWith('Controlled'));
const stoppedBy = (text) => first.records.filter((r) => r.stopped.includes(text)).map((r) => r.id);
const FAILED = { 'WF-001': [...stoppedBy('Leave without saving'), 'REG-02'], 'WF-002': ['AUT-08'], 'WF-003': stoppedBy('Nothing was saved'), 'WF-004': ['SCH-16'], 'WF-005': ['UX-03'], 'WF-006': ['UX-02'] };
export const DEFECTS = REGISTER.map((d) => ({ ...d, failedIn: d.kind === 'Controlled' ? [{ run: faultRun.id, cases: [d.cases[0]] }] : FAILED[d.id] ? [{ run: first.id, cases: FAILED[d.id] }] : [] }));
export const evidenceFor = (caseId, runId) => EVIDENCE.filter((e) => e.case === caseId && (!runId || e.run === runId));
let n = 0;
export const executions = runs.flatMap((run) => run.records.map((r) => {
  const c = TEST_CASES.find((x) => x.id === r.id);
  const defects = DEFECTS.filter((d) => d.failedIn.some((f) => f.run === run.id && f.cases.includes(r.id)));
  return { no: `EX-${String(++n).padStart(4, '0')}`, run: run.id, phase: run.phase, case: r.id, module: c.module, build: r.build, browser: r.browser, platform: run.platform, method: methodOf(c, r), status: r.status, actual: actualText(r), difference: r.differences.map(readable).join('\n') || readable(r.stopped), date: r.startedAt.slice(0, 10), time: r.startedAt.slice(11, 16), seconds: Math.round(r.durationMs / 100) / 10, repeated: r.earlierAttempt ? `Repeated. First attempt: ${r.earlierAttempt.status} (${[...r.earlierAttempt.differences, r.earlierAttempt.stopped].filter(Boolean).join('; ')}). ${r.earlierAttempt.reason}` : '', defects: defects.map((d) => d.id), evidence: evidenceFor(r.id, run.id).map((e) => e.id) };
}));
export const cases = TEST_CASES.map((c) => {
  const last = executions.filter((e) => e.case === c.id && e.run === FINAL).at(-1);
  const defects = DEFECTS.filter((d) => d.cases.includes(c.id));
  const retested = defects.length ? (last?.status === 'Passed' ? 'Passed' : last?.status ?? 'Not executed') : 'Not needed';
  return { ...c, scenarioName: SCENARIOS[c.scenario], last, status: last?.status ?? 'Not executed', defects: defects.map((d) => d.id), retest: retested, evidence: evidenceFor(c.id).filter((e) => e.kind === 'Execution').map((e) => e.id), defectEvidence: evidenceFor(c.id).filter((e) => e.kind !== 'Execution').map((e) => e.id) };
});
export const count = (list, key, value) => list.filter((x) => x[key] === value).length;
/** Results per browser and platform in the last runs on Windows and in GitHub Actions, one line per run. */
export const coverage = runs.filter((r) => r.phase === finalRun.phase && r.id !== 'R6-final').flatMap((run) => { const groups = {}; for (const r of run.records.filter((x) => x.id !== 'REG-02')) (groups[r.browser] ??= []).push(r); return Object.entries(groups).map(([browser, list]) => ({ run: run.id, platform: run.platform, name: browser.split(' ')[0], version: browser.replace(/^\S+ /, ''), cases: list.map((r) => r.id), passed: list.filter((r) => r.status === 'Passed').length, blocked: list.filter((r) => r.status === 'Blocked').length, failed: list.filter((r) => r.status === 'Failed').length })); });
export const stats = (() => {
  const s = { total: cases.length, passed: count(cases, 'status', 'Passed'), failed: count(cases, 'status', 'Failed'), blocked: count(cases, 'status', 'Blocked'), notExecuted: count(cases, 'status', 'Not executed') };
  s.executed = s.passed + s.failed; s.passRate = s.passed / s.executed; s.executionRate = s.executed / s.total;
  s.requirements = R.REQUIREMENTS.length;
  s.covered = R.REQUIREMENTS.filter((r) => cases.some((c) => c.reqs.includes(r.id))).length;
  const state = (r) => { const m = cases.filter((c) => c.reqs.includes(r.id)); return m.some((c) => c.status === 'Failed') ? 'Failed' : m.every((c) => c.status === 'Passed') ? 'Verified' : m.some((c) => c.status === 'Passed') ? 'Partly verified' : 'Not executed'; };
  s.requirementStates = Object.fromEntries(['Verified', 'Partly verified', 'Not executed', 'Failed'].map((k) => [k, R.REQUIREMENTS.filter((r) => state(r) === k).length]));
  s.verified = s.requirementStates.Verified;
  s.natural = DEFECTS.filter((d) => d.kind === 'Genuine'); s.controlled = DEFECTS.filter((d) => d.kind === 'Controlled');
  s.byFirst = s.natural.filter((d) => d.foundBy.startsWith('First')).length; s.byExplore = s.natural.filter((d) => d.foundBy.startsWith('Exploratory')).length; s.byReview = s.natural.filter((d) => d.foundBy.startsWith('AI code review')).length; s.byEngine = s.natural.length - s.byFirst - s.byExplore - s.byReview;
  s.open = DEFECTS.filter((d) => !d.status.startsWith('Closed')).length;
  s.executions = executions.length;
  return s;
})();
/** Browsers without a result. The texts of all documents use this value. */
export const browsersLeft = cases.find((c) => c.id === 'CMP-03').status === 'Passed' ? 'Safari' : 'Firefox and Safari';
const platforms = [...new Set(runs.map((r) => r.platform))];
export const platformText = platforms.length > 1 ? platforms.join(' and ') : `${platforms[0]} only`;
export { R, TEST_CASES, SCENARIOS, REGRESSION_SETS, SESSIONS, RUNS };
