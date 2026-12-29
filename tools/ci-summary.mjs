// Joins the records of all parts of a GitHub Actions run, writes the summary of the run and fails if a case failed or has no record.
import { appendFileSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { addRegressionSet, number, readRecords, SCRIPTED, sortRecords } from '../qa/automation/collect.mjs';
import { TEST_CASES } from '../qa/data/test-cases.mjs';

const ROOT = resolve(import.meta.dirname, '..'); const OUT = resolve(ROOT, 'ci-results'); mkdirSync(OUT, { recursive: true });
const env = process.env; const PDF_ONLY = ['SCH-05', 'REP-06']; const title = (id) => TEST_CASES.find((c) => c.id === id).title;
const RUNS = [
  { dir: 'ci', name: 'Chromium, with the main workflow in Chrome, Edge, Firefox and WebKit', cases: SCRIPTED, set: true },
  { dir: 'ci-firefox', name: 'Same cases in Firefox', cases: SCRIPTED.filter((id) => !id.startsWith('CMP') && !PDF_ONLY.includes(id)) },
  { dir: 'ci-webkit', name: 'Same cases in the WebKit engine', cases: SCRIPTED.filter((id) => !id.startsWith('CMP') && !PDF_ONLY.includes(id)) },
];
let bad = 0; const rows = []; const details = [];
for (const run of RUNS) {
  const dir = resolve(ROOT, `.qa-tmp/runs/${run.dir}`); const records = existsSync(dir) ? readRecords(dir) : [];
  const missing = run.cases.filter((id) => !records.some((r) => r.id === id)); if (run.set) addRegressionSet(records, run.dir); sortRecords(records);
  const failed = records.filter((r) => r.status === 'Failed'); const blocked = records.filter((r) => r.status === 'Blocked'); bad += failed.length + missing.length;
  rows.push(`| ${run.name} | ${records.length} | ${number(records, 'Passed')} | ${number(records, 'Failed')} | ${blocked.length} | ${missing.length} |`);
  for (const r of blocked) details.push(`- **${r.id}** ${title(r.id)} (${r.browser}), blocked: ${r.actual.at(-1).replace('Blocked: ', '')}`);
  for (const r of failed) details.push(`- **${r.id}** ${title(r.id)} (${r.browser}): ${[...r.differences, r.stopped].filter(Boolean).join(' / ').replace(/\s+/g, ' ').slice(0, 600)}`);
  for (const id of missing) details.push(`- **${id}** ${title(id)} (${run.name}): no record`);
  writeFileSync(resolve(OUT, `${run.dir}.json`), JSON.stringify({ run: run.dir, title: run.name, date: records[0]?.startedAt.slice(0, 10), environment: `GitHub Actions, Ubuntu ${env.ImageOS?.replace('ubuntu', '') ?? ''}.04, Node.js ${process.version.slice(1)}, server on the same machine, browser window 1280 x 860, browser time zone Asia/Karachi`, commit: env.GITHUB_SHA ?? null, url: env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : null, records }, null, 1));
  if (existsSync(resolve(dir, 'shots'))) cpSync(resolve(dir, 'shots'), resolve(OUT, `${run.dir}-shots`), { recursive: true });
}
const human = TEST_CASES.filter((c) => c.plan === 'Human').map((c) => c.id);
const text = `## Test cases of the healthcare CRM demonstration\n\n| Run | Records | Passed | Failed | Blocked | No record |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n\n${details.length ? `### Not passed\n\n${details.join('\n')}\n\n` : ''}These are automated runs. ${human.length} cases need a person and have no script: ${human.join(', ')}. The cases about printing to PDF (${PDF_ONLY.join(', ')}) run in Chromium only. All data is fictional.\n`;
console.log(text); if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, text); process.exitCode = bad ? 1 : 0;
