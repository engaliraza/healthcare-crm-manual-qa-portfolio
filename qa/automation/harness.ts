import { test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_CASES } from '../data/test-cases.mjs';

const ROOT = resolve(process.env.SUT_DIR ?? resolve(import.meta.dirname, '../..'));
const TMP = resolve(import.meta.dirname, '../../.qa-tmp');
export const RUN = process.env.RUN_ID ?? 'local';
const FAULTS = process.env.SUT_FAULTS ?? '';
/** Random delay of every answer of the server in milliseconds. Shows scripts that read a page too early: JITTER=300 node qa/automation/execute.mjs dry-jitter */
const JITTER = Number(process.env.JITTER ?? 0);
const PASSWORD = process.env.DEMO_PASSWORD ?? 'Wrenfield-Demo-1';
/** Controlled fault that each case is meant to detect, used only for the faulty build. */
export const FAULT_FOR: Record<string, string> = { 'RB-03': 'CF-01', 'INS-05': 'CF-02', 'SCH-06': 'CF-03', 'SCH-05': 'CF-04', 'PAT-02': 'CF-05', 'DSH-01': 'CF-06', 'INS-03': 'CF-07', 'RB-05': 'CF-08', 'ADM-12': 'CF-09', 'CON-02': 'CF-10' };

export type Server = { url: string; child: ChildProcess; stop: () => Promise<void>; output: () => string };
let nextPort = 0;
/** Content of a downloaded file. */
export async function readDownload(file: { saveAs: (path: string) => Promise<void> }) {
  const path = resolve(TMP, `downloads/${randomUUID()}`);
  await file.saveAs(path);
  return readFileSync(path, 'utf8');
}
/** Text of all pages of a PDF, and the number of text parts outside the printable width. */
export async function readPdf(pdf: Uint8Array) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({ data: new Uint8Array(pdf), verbosity: 0 }).promise;
  let text = ''; let beyond = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const width = page.getViewport({ scale: 1 }).width;
    for (const it of (await page.getTextContent()).items as { str: string; transform: number[]; width: number }[]) { text += `${it.str} `; if (it.str.trim() && it.transform[4] + it.width > width - 20) beyond++; }
  }
  return { pages: doc.numPages, text: text.replace(/\s+/g, ' ').trim(), beyond };
}
export async function startServer(options: { root?: string; env?: Record<string, string>; db?: string; faults?: string[]; script?: string } = {}): Promise<Server> {
  const port = Number(process.env.PORT_BASE ?? 4500) + (Number(process.env.TEST_PARALLEL_INDEX ?? 0) * 40) + (nextPort++ % 40);
  mkdirSync(resolve(TMP, 'db'), { recursive: true });
  const db = options.db ?? resolve(TMP, `db/${process.pid}-${port}.db`);
  const script = options.script ?? (options.faults?.length ? 'server/start-faulty.ts' : 'server/start.ts');
  const child = spawn(process.execPath, [script, ...(options.faults ?? [])], { cwd: options.root ?? ROOT, env: { ...process.env, PORT: String(port), DEMO_DB: db, ...options.env } });
  let text = '';
  child.stdout.on('data', (d) => { text += d; });
  child.stderr.on('data', (d) => { text += d; });
  const url = `http://localhost:${port}`;
  for (let i = 0; ; i++) {
    if (await fetch(`${url}/api/meta`).then((r) => r.ok, () => false)) break;
    if (i > 100) throw new Error(`Server did not start: ${text}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  const stop = () => new Promise<void>((done) => { if (child.exitCode !== null || child.signalCode !== null) return done(); child.once('exit', () => done()); child.kill(); });
  return { url, child, stop, output: () => text };
}

export const USERS = { intake: 'imogen.fairweather', intake2: 'caspian.reedley', manager: 'marguerite.ashdown', manager2: 'tobias.wexcombe', clinician: 'linnea.marsh', billing: 'osric.penhallow', viewer: 'petra.vale', admin: 'rowan.tilbury' } as const;
export type Who = keyof typeof USERS;
export const SIX: Who[] = ['intake', 'manager', 'clinician', 'billing', 'viewer', 'admin'];
export const FIVE: Who[] = ['intake', 'manager', 'clinician', 'billing', 'viewer'];
export const NAME: Record<string, string> = { intake: 'Intake Coordinator', intake2: 'Intake Coordinator', manager: 'Admissions Manager', manager2: 'Admissions Manager', clinician: 'Clinician', billing: 'Billing User', viewer: 'Records Viewer', admin: 'System Administrator' };

/** Counts how a case worked: screens opened and requests sent without a screen. */
export const usage = { screens: 0, requests: 0 };
export type Answer = { status: number; body: any; text: string };
/** A short pause is not enough on a busy computer. After this call, every pause also waits until all answers of the server have arrived. */
export function calm(page: Page) {
  let open = 0;
  const api = (r: { url: () => string }) => r.url().includes('/api/');
  page.on('request', (r) => { if (api(r)) open++; });
  page.on('requestfinished', (r) => { if (api(r)) open--; });
  page.on('requestfailed', (r) => { if (api(r)) open--; });
  const pause = page.waitForTimeout.bind(page);
  page.waitForTimeout = async (ms: number) => { await pause(ms); for (let quiet = 0, n = 0; quiet < 3 && n < 200; n++) { quiet = open > 0 ? 0 : quiet + 1; await pause(40); } };
}
export class Person {
  page: Page; ctx: BrowserContext; url: string; who: Who;
  constructor(page: Page, ctx: BrowserContext, url: string, who: Who) {
    this.page = page; this.ctx = ctx; this.url = url; this.who = who;
    calm(page);
  }
  /** Sends a request directly, without the screen, with the session of this person. */
  async send(method: string, path: string, data?: unknown): Promise<Answer> {
    usage.requests++;
    const res = await this.ctx.request.fetch(`${this.url}/api${path}`, { method, data: data as object, headers: { 'X-Wrenfield': '1' }, failOnStatusCode: false });
    const text = await res.text();
    let body: any = null;
    try { body = JSON.parse(text); } catch { /* CSV */ }
    return { status: res.status(), body, text };
  }
  async open(path: string) { usage.screens++; await this.page.goto(this.url + path); await this.page.locator('h1').first().waitFor(); await this.page.waitForTimeout(40); await this.page.locator('.skeleton').first().waitFor({ state: 'detached' }).catch(() => {}); await this.page.locator('h1').first().waitFor(); }
  /** Heading of the page, read until it no longer changes. With the expected heading, the page has up to five seconds to get there. What is read at the end is compared, whatever it is. */
  h1 = async (expected?: string) => { const read = async () => (await this.page.locator('h1').first().innerText()).trim(); for (let n = 0; expected && n < 50 && (await read().catch(() => '')) !== expected; n++) await this.page.waitForTimeout(100); let last = await read(); for (let same = 0, n = 0; same < 2 && n < 40; n++) { await this.page.waitForTimeout(100); const now = await read(); same = now === last ? same + 1 : 0; last = now; } return last; };
  status = async () => (await this.page.locator('.status-line .badge').innerText()).trim();
  text = async () => await this.page.locator('#content').innerText();
  toast = async () => { const t = this.page.locator('.toast div'); await t.waitFor(); return (await t.innerText()).trim(); };
  dialog = () => this.page.getByRole('dialog');
  menu = async () => (await this.page.getByRole('navigation', { name: 'Main' }).getByRole('link').allInnerTexts()).map((t) => t.trim());
  button = (name: string | RegExp) => this.page.getByRole('button', { name, exact: typeof name === 'string' });
  link = (name: string | RegExp) => this.page.getByRole('link', { name, exact: typeof name === 'string' });
  field = (label: string) => this.page.getByLabel(label);
  /** Error text shown at a field, or an empty string. */
  async fieldError(label: string) {
    const box = this.page.locator('.field', { has: this.page.locator('label, legend', { hasText: label }) }).locator('.error').first();
    return (await box.count()) ? (await box.innerText()).trim() : '';
  }
  async export(path: string) { const r = await this.send('GET', path); return { ...parseCsv(r.text), status: r.status, raw: r.text }; }
}

/** Collects what was observed. "Actual result" in the workbook is this text, never a copy of the expected result. */
export class Recorder {
  id: string; blocked = ''; actual: string[] = []; failures: string[] = []; shots: { file: string; caption: string }[] = [];
  constructor(id: string) { this.id = id; }
  note(text: string) { this.actual.push(text); }
  /** The case cannot be carried out with this browser. It counts as blocked, not as passed. The caller has to prove the reason first. */
  block(reason: string): never { this.blocked = reason; this.actual.push(`Blocked: ${reason}`); throw new Error('Blocked'); }
  is(label: string, observed: unknown, required: unknown) {
    this.actual.push(`${label}: ${show(observed)}`);
    if (JSON.stringify(observed) !== JSON.stringify(required)) this.failures.push(`${label}: observed ${show(observed)}, required ${show(required)}`);
  }
  has(label: string, observed: string, part: string) {
    this.actual.push(`${label}: ${show(observed)}`);
    if (!observed.includes(part)) this.failures.push(`${label}: observed ${show(observed)}, required text containing ${show(part)}`);
  }
  yes(label: string, holds: boolean, observed: string, required = 'the condition to hold') {
    this.actual.push(`${label}: ${observed}`);
    if (!holds) this.failures.push(`${label}: observed ${observed}, required ${required}`);
  }
  async shot(page: Page, caption: string, options: { full?: boolean } = {}) {
    const dir = resolve(TMP, `runs/${RUN}/shots`);
    mkdirSync(dir, { recursive: true });
    const file = `${this.id}-${this.shots.length + 1}.png`;
    await page.waitForTimeout(80);
    await page.screenshot({ path: resolve(dir, file), fullPage: options.full, animations: 'disabled' });
    this.shots.push({ file, caption });
  }
}
const show = (v: unknown) => { const s = Array.isArray(v) ? `[${v.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ')}]` : v === '' ? '(none)' : typeof v === 'object' ? JSON.stringify(v) : `${v}`; return s.length > 420 ? `${s.slice(0, 420)}…` : s; };

export function parseCsv(text: string) {
  const rows: string[][] = [[]];
  let cell = ''; let quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) { if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { rows.at(-1)!.push(cell); cell = ''; }
    else if (ch === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
    else cell += ch;
  }
  if (rows.at(-1)!.length === 0 && !cell) rows.pop(); else rows.at(-1)!.push(cell);
  const [header = [], ...lines] = rows;
  return { header, widths: [...new Set(rows.map((r) => r.length))], rows: lines.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]]))) as Record<string, string>[] };
}

export type App = { url: string; as: (who: Who, path?: string, server?: Server) => Promise<Person>; guest: (server?: Server, options?: object) => Promise<Page>; reset: () => Promise<void>; launch: typeof startServer; browser: Browser };
export const PASS = PASSWORD;

const test = base.extend<{ app: App }, { server: Server }>({
  // The browser runs as its own process and is ended directly. A normal close can take very long on a busy computer.
  browser: [async ({ playwright, browserName, channel }, use) => {
    const host = await playwright[browserName].launchServer({ channel });
    const browser = await playwright[browserName].connect(host.wsEndpoint());
    await use(browser);
    await Promise.race([host.kill(), new Promise((r) => setTimeout(r, 3000))]);
  }, { scope: 'worker' }],
  server: [async ({}, use) => { const s = await startServer(); await use(s); await s.stop(); }, { scope: 'worker', auto: false }],
});

type Body = (app: App, rec: Recorder) => Promise<void>;
/** Runs one test case and writes its record, whatever the outcome. */
export function tc(id: string, body: Body, options: { timeout?: number } = {}) {
  const info = TEST_CASES.find((c: { id: string }) => c.id === id);
  if (!info) throw new Error(`Unknown test case ${id}`);
  test(`${id} ${info.title}`, async ({ browser, server, contextOptions }, testInfo) => {
    if (options.timeout) test.setTimeout(options.timeout);
    const rec = new Recorder(id);
    const started = new Date();
    const extra: Server[] = [];
    const contexts: BrowserContext[] = [];
    let sut = server;
    if (FAULTS) { sut = await startServer({ faults: [FAULT_FOR[id]] }); extra.push(sut); }
    const make = async (o: object = {}) => { const c = await browser.newContext({ ...contextOptions, viewport: { width: 1280, height: 860 }, timezoneId: 'Asia/Karachi', locale: 'en-US', ...o }); c.setDefaultTimeout(15_000); c.setDefaultNavigationTimeout(30_000); contexts.push(c); if (JITTER) await c.route('**/api/**', async (route) => { await new Promise((ok) => setTimeout(ok, Math.random() * JITTER)); await route.continue().catch(() => {}); }); return c; };
    const signIn = async (ctx: BrowserContext, url: string, who: Who) => {
      const r = await ctx.request.post(`${url}/api/login`, { data: { username: USERS[who], password: PASSWORD }, headers: { 'X-Wrenfield': '1' } });
      if (!r.ok()) throw new Error(`Login of ${who} failed: ${r.status()}`);
    };
    const app: App = {
      url: sut.url, browser, launch: async (o) => { const s = await startServer(o); extra.push(s); return s; },
      guest: async (s, o) => { const c = await make(o); const p = await c.newPage(); calm(p); await p.goto((s ?? sut).url); usage.screens++; return p; },
      as: async (who, path, s) => { const c = await make(); const url = (s ?? sut).url; await signIn(c, url, who); const person = new Person(await c.newPage(), c, url, who); if (path) await person.open(path); return person; },
      reset: async () => { const c = await make(); await signIn(c, sut.url, 'admin'); await c.request.post(`${sut.url}/api/admin/reset`, { headers: { 'X-Wrenfield': '1' } }); },
    };
    const meta = await (await fetch(`${sut.url}/api/meta`)).json() as any;
    let stopped = '';
    try {
      await app.reset();
      usage.screens = 0; usage.requests = 0;
      await body(app, rec);
    } catch (error) {
      if (!rec.blocked) stopped = String((error as Error).message ?? error).replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join(' ').slice(0, 600);
    } finally {
      const failed = Boolean(stopped || rec.failures.length);
      const dir = resolve(TMP, `runs/${RUN}`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, `${id}.json`), JSON.stringify({
        id, run: RUN, build: `${meta.version}${meta.faulty ? ` faulty (${Object.keys(meta.faults).length === 10 && FAULTS ? FAULT_FOR[id] : 'all'})` : ''}`, browser: `${testInfo.project.name} ${browser.version()}`, status: rec.blocked ? 'Blocked' : failed ? 'Failed' : 'Passed',
        method: usage.screens && usage.requests ? 'Automated browser execution with server requests' : usage.screens ? 'Automated browser execution' : 'Automated server requests',
        actual: rec.actual, differences: rec.failures, stopped, evidence: rec.shots, startedAt: started.toISOString(), durationMs: Date.now() - started.getTime(),
      }, null, 1));
      // The record is complete at this point. Closing a browser window must not take longer than five seconds.
      const limit = (work: Promise<unknown>) => Promise.race([work.catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
      for (const c of contexts) await limit(c.close());
      for (const s of extra) await limit(s.stop());
    }
    if (rec.blocked) test.skip(true, rec.blocked);
    if (stopped) throw new Error(`Stopped: ${stopped}`);
    if (rec.failures.length) throw new Error(rec.failures.join('\n'));
  });
}
export const cleanDb = () => rmSync(resolve(TMP, 'db'), { recursive: true, force: true });

/** Waits for the page that should follow a save. If it does not come, the error says what is on the screen instead. */
export async function landed(page: Page, address: RegExp) {
  try { await page.waitForURL((u) => address.test(u.pathname), { timeout: 9_000 }); await page.waitForTimeout(60); } catch {
    const dialog = (await page.getByRole('dialog').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).join(' ');
    const alert = (await page.getByRole('alert').allInnerTexts()).join(' ');
    const toast = (await page.locator('.toast').innerText().catch(() => '')).trim();
    throw new Error(`After saving, the address is still ${new URL(page.url()).pathname}.${dialog ? ` A dialog is open: "${dialog}".` : ''}${alert ? ` Message: "${alert}".` : ''}${toast ? ` Confirmation shown: "${toast}".` : ''}`);
  }
}

// ---------------------------------------------------------------- Steps that many cases share
export type PatientInput = { first?: string; last?: string; dob?: string; phone?: string; email?: string; address?: string };
export const PATIENT: Required<Omit<PatientInput, 'email' | 'address'>> = { first: 'Zelda', last: 'Testwell', dob: '1988-02-14', phone: '202-555-0160' };
export async function fillPatient(p: Page, v: PatientInput) {
  for (const [label, value] of [['First name', v.first], ['Last name', v.last], ['Date of birth', v.dob], ['Contact phone', v.phone], ['Email', v.email], ['Address', v.address]] as const) if (value !== undefined) await p.getByLabel(label).fill(value);
}
export type ReferralInput = { source?: string; provider?: string; programme?: string; facility?: string; received?: string; reason?: string; priority?: string; funding?: string };
export const REFERRAL = { source: 'External provider', provider: 'Provider Alpha (fictional)', programme: 'Residential Programme', facility: 'Riverside', reason: 'Family doctor recommends a residential stay.' };
export async function fillReferral(p: Page, v: ReferralInput) {
  if (v.source !== undefined) await p.getByLabel('Source type').selectOption(v.source);
  if (v.provider !== undefined) await p.getByLabel('Referring provider').selectOption(v.provider);
  if (v.programme !== undefined) await p.getByLabel('Programme').selectOption(v.programme);
  if (v.facility !== undefined) await p.getByLabel('Facility').selectOption(v.facility);
  if (v.received !== undefined) await p.getByLabel('Received date').fill(v.received);
  if (v.priority !== undefined) await p.getByLabel('Priority').selectOption(v.priority);
  if (v.reason !== undefined) await p.getByLabel('Reason for referral').fill(v.reason);
}
export async function saveReferral(person: Person) {
  await person.button('Save referral').click();
  await landed(person.page, /\/referrals\/REF-\d+$/);
  await person.page.locator('.status-line').waitFor();
  return person.h1();
}
export const REF_BODY = { patient_mrn: 'WF-10017', source_type: 'external', provider_id: 1, programme: 'Partial Day Programme', facility_id: 1, priority: 'routine', funding: 'insurance', received_date: '2026-12-14', reason: 'Prepared for a test case.' };
export const PATIENT_BODY = { first_name: 'Zelda', last_name: 'Testwell', dob: '1988-02-14', phone: '2025550160' };
export async function confirm(person: Person, name: string, reason?: string) {
  if (reason !== undefined) await person.dialog().locator('textarea, select').first().fill(reason);
  await person.dialog().getByRole('button', { name, exact: true }).click();
  await person.page.waitForTimeout(80);
}
/** Opens a referral and performs one status action through the screen. */
export async function act(person: Person, ref: string, action: string, reason?: string) {
  await person.open(`/referrals/${ref}`);
  await person.button(action).click();
  await confirm(person, action, reason);
  await person.dialog().waitFor({ state: 'detached' });
  await person.page.waitForTimeout(80);
  await person.page.waitForFunction(() => !document.querySelector('.skeleton'));
}
export async function fillSlot(p: Page, v: { facility?: string; room?: string; date?: string; time?: string; duration?: string }) {
  if (v.facility) await p.getByLabel('Facility').selectOption(v.facility);
  if (v.room) await p.getByLabel('Room').selectOption(v.room);
  if (v.date) await p.getByLabel('Date').fill(v.date);
  if (v.time) await p.getByLabel('Start time').selectOption(v.time);
  if (v.duration) await p.getByLabel('Duration').selectOption(v.duration);
}
export const alertText = async (scope: Page | ReturnType<Page['getByRole']>) => { const a = scope.getByRole('alert').first(); await a.waitFor(); return (await a.innerText()).trim(); };
export const refs = async (person: Person) => (await person.page.locator('table tbody tr td:first-child').allInnerTexts()).map((t) => t.trim());
export const total = async (person: Person) => Number(/^(\d+)/.exec(await person.page.locator('.pager > span').first().innerText())![1]);
