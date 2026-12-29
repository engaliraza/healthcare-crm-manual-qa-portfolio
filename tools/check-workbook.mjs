// Independent check: reads the values that Excel calculated and compares them with the raw run records and case data.
// It does not use the shared model of the generators, so that an error there would be noticed.
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_CASES } from '../qa/data/test-cases.mjs';
import { REQUIREMENTS } from '../qa/data/requirements.mjs';
import { DEFECTS } from '../qa/data/defects.mjs';
import { RUNS } from '../qa/data/runs.mjs';
const ROOT = resolve(import.meta.dirname, '..'); const file = process.argv[2] ?? resolve(ROOT, 'deliverables/Healthcare-CRM-QA-Portfolio.xlsx');
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(file); const layout = JSON.parse(readFileSync(resolve(ROOT, 'tools/workbook-layout.json'), 'utf8'));
const rec = Object.fromEntries(RUNS.map((r) => [r.id, JSON.parse(readFileSync(resolve(ROOT, `qa/results/${r.id}.json`), 'utf8')).records])); const last = rec[RUNS.at(-1).id];
const status = (c) => last.find((r) => r.id === c.id)?.status ?? 'Not executed'; const n = (f) => TEST_CASES.filter(f).length;
// ExcelJS does not return calculated zeros, so calculated values are read directly from the file.
const zip = await JSZip.loadAsync(readFileSync(file)); const raw = {}; const book = await zip.file('xl/workbook.xml').async('string'); const rels = await zip.file('xl/_rels/workbook.xml.rels').async('string');
for (const [, name, id] of book.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)) { const target = new RegExp(`<Relationship [^>]*Id="${id}"[^>]*`).exec(rels)[0].match(/Target="([^"]+)"/)[1].replace(/^\/xl\//, ''); const xml = await zip.file(`xl/${target}`).async('string'); raw[name] = {}; for (const [, a, attr, body = ''] of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) { const t = /t="(\w+)"/.exec(attr)?.[1]; if (body.includes('<f')) { const v = /<v>(.*?)<\/v>/s.exec(body)?.[1]; raw[name][a] = v === undefined ? undefined : t === 'str' ? v.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : t === 'e' ? { error: v } : Number(v); } } }
const D = wb.getWorksheet('Executive Dashboard'); const val = (ws, a) => (a in raw[ws.name] ? raw[ws.name][a] : ws.getCell(a).value);
let ok = 0; const bad = []; const same = (what, got, want) => { const equal = typeof want === 'number' ? Math.abs(Number(got) - want) < 1e-9 : got === want; if (equal) ok++; else bad.push(`${what}: workbook ${got}, records ${want}`); };
const passed = n((c) => status(c) === 'Passed'); const failed = n((c) => status(c) === 'Failed');
same('Total cases', val(D, 'A5'), TEST_CASES.length); same('Executed', val(D, 'B5'), passed + failed); same('Pass rate', val(D, 'D5'), passed / (passed + failed)); same('Execution rate', val(D, 'F5'), (passed + failed) / TEST_CASES.length); same('Requirements covered', val(D, 'J5'), REQUIREMENTS.filter((r) => TEST_CASES.some((c) => c.reqs.includes(r.id))).length / REQUIREMENTS.length); same('Open defects', val(D, 'L5'), 0); same('Genuine defects closed', val(D, 'N5'), DEFECTS.filter((d) => d.kind === 'Genuine').length);
for (let r = layout.modFirst; r <= layout.modLast; r++) { const m = val(D, `A${r}`); const mine = TEST_CASES.filter((c) => c.module === m); same(`${m} cases`, val(D, `B${r}`), mine.length); ['Passed', 'Failed', 'Blocked', 'Not executed'].forEach((s, i) => same(`${m} ${s}`, val(D, `${'CDEF'[i]}${r}`), mine.filter((c) => status(c) === s).length)); }
same('Modules', layout.modLast - layout.modFirst + 1, new Set(TEST_CASES.map((c) => c.module)).size); same('Total row', val(D, `B${layout.total}`), TEST_CASES.length);
for (let r = layout.sevFirst; r <= layout.sevLast; r++) { const s = val(D, `J${r}`); same(`${s} natural`, val(D, `K${r}`), DEFECTS.filter((d) => d.severity === s && d.kind === 'Genuine').length); same(`${s} controlled`, val(D, `L${r}`), DEFECTS.filter((d) => d.severity === s && d.kind === 'Controlled').length); same(`${s} open`, val(D, `M${r}`), 0); }
same('Retest passed, natural', val(D, 'K17'), DEFECTS.filter((d) => d.kind === 'Genuine').length); same('Retest passed, controlled', val(D, 'L17'), DEFECTS.filter((d) => d.kind === 'Controlled').length);
for (let r = layout.histFirst; r <= layout.histLast; r++) { const id = val(D, `A${r}`); same(`${id} records`, val(D, `C${r}`), rec[id].length); ['Passed', 'Failed', 'Blocked'].forEach((s, i) => same(`${id} ${s}`, val(D, `${'DEF'[i]}${r}`), rec[id].filter((x) => x.status === s).length)); }
let methods = 0; for (let r = 23; r <= 28; r++) methods += val(D, `M${r}`); same('Sum of execution methods', methods, TEST_CASES.length); same('Human execution', val(D, 'M27'), 0);
for (let r = layout.checkFirst; r <= layout.checkLast; r++) same(`Self-check ${val(D, `A${r}`)}`, val(D, `F${r}`), 'OK');
const Q = wb.getWorksheet('Requirements'); REQUIREMENTS.forEach((q, i) => { const m = TEST_CASES.filter((c) => c.reqs.includes(q.id)); const p = m.filter((c) => status(c) === 'Passed').length; same(`${q.id} linked`, val(Q, `H${6 + i}`), m.length); same(`${q.id} result`, val(Q, `K${6 + i}`), m.some((c) => status(c) === 'Failed') ? 'Failed' : p === m.length ? 'Verified' : p ? 'Partly verified' : 'Not executed'); });
const T = wb.getWorksheet('Test Cases'); TEST_CASES.forEach((c, i) => { same(`${c.id} status`, val(T, `P${6 + i}`), status(c)); const a = val(T, `O${6 + i}`); if (status(c) === 'Not executed') same(`${c.id} has no actual result`, a, null); });
let formulas = 0; let errors = 0; for (const [name, cells] of Object.entries(raw)) for (const [a, v] of Object.entries(cells)) { formulas++; if (v === undefined || v?.error) { errors++; bad.push(`${name}!${a}: ${v?.error ?? 'no value'}`); } }
console.log(`${ok} figures agree with the records, ${bad.length} differences. ${wb.worksheets.length} sheets, ${formulas} formulas, ${errors} without a value.`); console.log(`Recommendation: ${val(D, `J${layout.recommendation}`)}`); if (bad.length) { console.log(bad.slice(0, 30).join('\n')); process.exit(1); }
