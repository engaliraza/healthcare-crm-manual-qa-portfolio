// Shared by the local run (execute.mjs) and the summary in GitHub Actions: joins single records to one run.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_CASES } from '../data/test-cases.mjs';

export const SCRIPTED = TEST_CASES.filter((c) => c.plan !== 'Human' && c.id !== 'REG-02').map((c) => c.id);
export const readRecords = (dir, kept = new Set()) => readdirSync(dir).filter((f) => /^[A-Z0-9]+-\d+\.json$/.test(f) && !kept.has(f)).map((f) => JSON.parse(readFileSync(resolve(dir, f), 'utf8')));
/** REG-02 is the combined result of its member cases in the same run. */
export function addRegressionSet(records, run) {
  const set = TEST_CASES.find((c) => c.id === 'REG-02').set;
  if (!set.every((id) => records.some((r) => r.id === id))) return;
  const m = records.filter((r) => set.includes(r.id)); const bad = m.filter((r) => r.status !== 'Passed').map((r) => r.id);
  records.push({ id: 'REG-02', run, build: m[0].build, browser: m[0].browser, status: bad.length ? 'Failed' : 'Passed', actual: [`Members executed in this run: ${m.length}`, `Passed: ${m.filter((r) => r.status === 'Passed').map((r) => r.id).join(', ') || 'none'}`, `Failed: ${bad.join(', ') || 'none'}`], differences: bad.length ? [`Failed members: ${bad.join(', ')}`] : [], stopped: '', evidence: [], startedAt: m.map((r) => r.startedAt).sort()[0], durationMs: 0 });
}
const order = TEST_CASES.map((c) => c.id);
export const sortRecords = (records) => records.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
export const number = (records, status) => records.filter((r) => r.status === status).length;
