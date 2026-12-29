// Runs test cases in independent parts at the same time and merges their records into qa/results/<RUN>.json.
// node qa/automation/execute.mjs R1 --title "First execution" [--only RB-03,INS-05] [--faulty]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_CASES } from '../data/test-cases.mjs';

const here = import.meta.dirname; const root = resolve(here, '../..');
const args = process.argv.slice(2); const run = args[0];
const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
const only = opt('only')?.split(','); const merge = opt('merge'); const faulty = args.includes('--faulty');
const dir = resolve(root, `.qa-tmp/runs/${run}`); if (!args.includes('--merge')) rmSync(dir, { recursive: true, force: true }); else for (const id of only) rmSync(resolve(dir, `${id}.json`), { force: true }); mkdirSync(dir, { recursive: true }); const kept = new Set(args.includes('--merge') ? readdirSync(dir) : []);
const parts = Math.min(4, only ? Math.ceil(only.length / 3) : 4); const started = Date.now();
const part = (i) => new Promise((done) => {
  const cli = resolve(root, 'node_modules/@playwright/test/cli.js');
  const a = [cli, 'test', '--config', 'qa/automation/playwright.config.ts', `--shard=${i + 1}/${parts}`, ...(only ? ['--grep', `^(${only.join('|')}) |(${only.join('|')})\\b`] : [])];
  const c = spawn(process.execPath, a, { cwd: root, env: { ...process.env, RUN_ID: run, PORT_BASE: String(4500 + i * 400), WORKERS: process.env.WORKERS ?? '1', ...(faulty ? { SUT_FAULTS: 'one per case' } : {}) } });
  let text = ''; c.stdout.on('data', (d) => { text += d; }); c.stderr.on('data', (d) => { text += d; }); const cap = setTimeout(() => { text += '\nPART STOPPED AT THE TIME LIMIT'; c.kill(); }, Number(opt('cap') ?? 270) * 1000); c.on('exit', () => { clearTimeout(cap); done(text); });
});
const outputs = await Promise.all(Array.from({ length: parts }, (_, i) => part(i)));
const records = readdirSync(dir).filter((f) => f.endsWith('.json') && !kept.has(f)).map((f) => JSON.parse(readFileSync(resolve(dir, f), 'utf8')));
// A browser that cannot be started blocks its case. It is neither passed nor failed.
const wanted = only ?? TEST_CASES.filter((c) => c.plan !== 'Human' && c.id !== 'REG-02').map((c) => c.id);
for (const id of wanted.filter((x) => !records.some((r) => r.id === x))) {
  const why = outputs.map((o) => o.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')).find((o) => o.includes(`${id} `) && /Failed to launch browser/.test(o));
  if (why) records.push({ id, run, build: records[0].build, browser: { 'CMP-03': 'firefox 162.0.1 (test build)', 'CMP-04': 'webkit' }[id] ?? 'browser', status: 'Blocked', actual: ['The browser did not start (spawn error of the local test build). The application was not tested in this browser.'], differences: [], stopped: '', evidence: [], startedAt: new Date(started).toISOString(), durationMs: 0 });
}
const order = TEST_CASES.map((c) => c.id); 
// REG-02 is the combined result of its member cases in the same run.
const set = TEST_CASES.find((c) => c.id === 'REG-02').set;
if (set.every((id) => records.some((r) => r.id === id))) {
  const m = records.filter((r) => set.includes(r.id)); const bad = m.filter((r) => r.status !== 'Passed').map((r) => r.id);
  records.push({ id: 'REG-02', run, build: m[0].build, browser: m[0].browser, status: bad.length ? 'Failed' : 'Passed', actual: [`Members executed in this run: ${m.length}`, `Passed: ${m.filter((r) => r.status === 'Passed').map((r) => r.id).join(', ') || 'none'}`, `Failed: ${bad.join(', ') || 'none'}`], differences: bad.length ? [`Failed members: ${bad.join(', ')}`] : [], stopped: '', evidence: [], startedAt: m.map((r) => r.startedAt).sort()[0], durationMs: 0 });
}
// --merge "reason": repeats single cases of an existing run. The earlier attempt stays in the record.
if (merge) {
  const old = JSON.parse(readFileSync(resolve(root, `qa/results/${run}.json`), 'utf8')).records;
  for (const r of records) { const before = old.find((x) => x.id === r.id); if (before) r.earlierAttempt = { status: before.status, differences: before.differences, stopped: before.stopped, startedAt: before.startedAt, reason: merge }; }
  records.push(...old.filter((x) => !records.some((r) => r.id === x.id)));
}
records.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
const out = resolve(root, 'qa/results'); if (!existsSync(out)) mkdirSync(out);
if (!run.startsWith('dry')) writeFileSync(resolve(out, `${run}.json`), JSON.stringify({ run, title: opt('title') ?? run, date: records[0]?.startedAt.slice(0, 10), environment: 'Windows 11, Node.js server on this computer, browser window 1280 x 860, browser time zone Asia/Karachi', records }, null, 1));
const expected = only ?? TEST_CASES.filter((c) => c.plan !== 'Human' && c.id !== 'REG-02').map((c) => c.id);
const missing = expected.filter((id) => !records.some((r) => r.id === id));
if (missing.length) { console.log(`NO RECORD: ${missing.join(', ')}`); outputs.forEach((o, i) => console.log(`--- part ${i + 1}\n${o.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '').split('\n').filter((l) => l.trim()).slice(-4).join('\n').slice(0, 700)}`)); }
const n = (x) => records.filter((r) => r.status === x).length;
console.log(`${run}: ${records.length} records, ${n('Passed')} passed, ${n('Failed')} failed, ${n('Blocked')} blocked, ${Math.round((Date.now() - started) / 1000)} s`);
for (const r of records.filter((x) => x.status !== 'Passed')) console.log(`${r.id}: ${[...r.differences, r.stopped].filter(Boolean).join(' || ').replace(/\s+/g, ' ').slice(0, Number(opt('width') ?? 260))}`);
try { rmSync(resolve(root, '.qa-tmp/db'), { recursive: true, force: true }); } catch { /* a server may still be closing its file */ }
