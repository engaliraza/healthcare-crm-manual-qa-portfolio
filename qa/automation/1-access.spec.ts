import { landed, act, alertText, confirm, fillPatient, FIVE, NAME, PASS, Person, REF_BODY, PATIENT_BODY, SIX, tc, total, USERS, usage, type Answer, type Who } from './harness.ts';
import { MATRIX, REQUIREMENTS } from '../data/requirements.mjs';
import type { Page } from '@playwright/test';
void REQUIREMENTS;

const COLUMN: Record<string, number> = { intake: 1, manager: 2, clinician: 3, billing: 4, viewer: 5, admin: 6 };
/** Access level from the requirements matrix: F, V or –. */
const level = (area: string, who: Who) => { const row = (MATRIX as string[][]).find((r) => r[0] === area); if (!row) throw new Error(area); return row[COLUMN[who]]; };
const MENU: [string, string[]][] = [['Dashboard', ['Dashboard (role-specific)']], ['Patients', ['Patients: view']], ['Referrals', ['Referrals: view']], ['Approvals', ['Referrals: approve and reject']], ['Schedule', ['Schedule']], ['Insurance', ['Insurance: policy details']], ['Reports', ['Report: referral status', 'Report: appointments', 'Report: insurance']], ['Users', ['Users']], ['Audit log', ['Audit log']]];
const menuFor = (who: Who) => MENU.filter(([, areas]) => areas.some((a) => level(a, who) !== '–')).map(([m]) => m);
const signIn = async (p: Page, user: string, password: string) => { await p.getByLabel('Username').fill(user); await p.getByLabel('Password').fill(password); await p.getByRole('button', { name: 'Log in' }).click(); };

tc('AUT-01', async (app, rec) => {
  for (const who of SIX) {
    const p = await app.guest();
    await signIn(p, USERS[who], PASS);
    await p.getByRole('heading', { name: 'Dashboard' }).waitFor();
    const person = new Person(p, p.context(), app.url, who);
    rec.is(`${NAME[who]}: heading, role, user`, [await person.h1('Dashboard'), await p.locator('.eyebrow').innerText(), await p.locator('.who strong').innerText()], ['Dashboard', NAME[who], USERS[who].split('.').map((x) => x[0].toUpperCase() + x.slice(1)).join(' ')]);
    rec.is(`${NAME[who]}: menu`, await person.menu(), menuFor(who));
    if (who === 'intake') await rec.shot(p, 'Dashboard after login as Intake Coordinator');
    await p.getByRole('button', { name: 'Log out' }).click();
    await p.getByRole('heading', { name: 'Log in' }).waitFor();
  }
});
tc('AUT-02', async (app, rec) => {
  const p = await app.guest();
  await signIn(p, USERS.intake, 'not-the-password');
  const first = await alertText(p);
  await rec.shot(p, 'Message after a wrong password');
  await signIn(p, 'no.such.user', 'not-the-password');
  await p.waitForTimeout(300);
  const second = await alertText(p);
  rec.note(`Message for a wrong password: ${first}`);
  rec.is('Message for an unknown username', second, first);
  await p.getByLabel('Username').fill(''); await p.getByLabel('Password').fill(''); await p.getByRole('button', { name: 'Log in' }).click();
  rec.has('Message for empty fields', await alertText(p), 'Enter your username and password');
  usage.requests++; rec.is('Request with this browser session', (await p.context().request.get(`${app.url}/api/me`)).status(), 401);
});
tc('AUT-03', async (app, rec) => {
  const p = await app.guest();
  const messages: string[] = [];
  for (let i = 0; i < 6; i++) { await signIn(p, USERS.intake, i < 5 ? 'wrong' : PASS); await p.waitForTimeout(250); messages.push(await alertText(p)); }
  rec.yes('Attempts 1 to 4', new Set(messages.slice(0, 4)).size === 1 && /not correct/.test(messages[0]), messages[0], 'the normal failure message');
  rec.has('Attempt 5', messages[4], 'Too many failed attempts');
  rec.has('Correct password directly afterwards', messages[5], 'Too many failed attempts');
  await rec.shot(p, 'Account locked after five failures');
  const s = await app.launch({ env: { LOCKOUT_SECONDS: '3' } });
  const t = await app.guest(s);
  for (let i = 0; i < 5; i++) { await signIn(t, USERS.intake, 'wrong'); await t.waitForTimeout(150); }
  await signIn(t, USERS.intake, PASS); await t.waitForTimeout(200);
  rec.has('Test server with a lock of 3 seconds, during the lock', await alertText(t), 'Too many failed attempts');
  await t.waitForTimeout(3200);
  await signIn(t, USERS.intake, PASS);
  await t.getByRole('heading', { name: 'Dashboard' }).waitFor();
  rec.note('After the lock: correct password accepted, dashboard shown');
});
tc('AUT-04', async (app, rec) => {
  const p = await app.guest();
  for (let round = 1; round <= 2; round++) {
    let last = '';
    for (let i = 0; i < 4; i++) { await signIn(p, USERS.intake2, 'wrong'); await p.waitForTimeout(200); last = await alertText(p); }
    rec.has(`Round ${round}, message after the fourth failure`, last, 'not correct');
    await signIn(p, USERS.intake2, PASS);
    await p.getByRole('heading', { name: 'Dashboard' }).waitFor();
    rec.note(`Round ${round}: correct password accepted, dashboard shown`);
    await p.getByRole('button', { name: 'Log out' }).click();
    await p.getByRole('heading', { name: 'Log in' }).waitFor();
  }
});
tc('AUT-05', async (app, rec) => {
  const a = await app.as('intake', '/patients');
  await a.open('/patients/WF-10001');
  const cookies = await a.ctx.cookies();
  await a.button('Log out').click();
  await a.page.getByLabel('Password').waitFor();
  rec.is('Page after logout', await a.h1('Log in'), 'Log in');
  await a.page.goBack().catch(() => {});
  await a.page.waitForTimeout(500);
  rec.is('Page after Back', await a.h1('Log in'), 'Log in');
  rec.is('Patient name visible after Back', (await a.page.locator('body').innerText()).includes('Larkspur'), false);
  await a.page.goto(`${app.url}/patients/WF-10001`);
  rec.is('Page at the direct address', await a.h1('Log in'), 'Log in');
  await a.ctx.addCookies(cookies);
  const old = await a.send('GET', '/patients/WF-10001');
  rec.is('Request with the old session', `${old.status} ${old.body.code}`, '401 session_ended');
});
tc('AUT-06', async (app, rec) => {
  const s = await app.launch({ env: { SESSION_IDLE_SECONDS: '3' } });
  const a = await app.as('intake', '/patients/new', s);
  await fillPatient(a.page, { first: 'Session', last: 'Keeper', dob: '1990-05-05', phone: '202-555-0170' });
  await a.page.waitForTimeout(3600);
  await a.button('Save patient').click();
  rec.is('Dialog after saving', await a.dialog().locator('h2').innerText(), 'Your session has ended');
  await rec.shot(a.page, 'Login dialog above the form after a timeout');
  await a.dialog().getByLabel('Password').fill(PASS);
  await a.dialog().getByRole('button', { name: 'Log in' }).click();
  await a.dialog().waitFor({ state: 'detached' });
  const values = [];
  for (const l of ['First name', 'Last name', 'Date of birth', 'Contact phone']) values.push(await a.page.getByLabel(l).inputValue());
  rec.is('Values in the form after login', values, ['Session', 'Keeper', '1990-05-05', '202-555-0170']);
  await a.button('Save patient').click();
  await landed(a.page, /WF-\d+$/);
  rec.is('Record after the second save', await a.h1('Session Keeper'), 'Session Keeper');
  rec.is('Patients named Keeper', (await a.send('GET', '/patients?search=keeper')).body.total, 1);
});
tc('AUT-07', async (app, rec) => {
  const s = await app.launch({ env: { SESSION_IDLE_SECONDS: '3' } });
  const a = await app.as('intake', '/patients', s);
  const codes: number[] = [];
  for (let i = 0; i < 4; i++) { await a.page.waitForTimeout(2000); codes.push((await a.send('GET', '/patients')).status); }
  rec.is('Answers at 2-second intervals with a 3-second limit (8 seconds in total)', codes, [200, 200, 200, 200]);
  await a.open('/referrals');
  rec.is('Screen after 8 seconds', await a.h1('Referrals'), 'Referrals');
});
tc('AUT-08', async (app, rec) => {
  const s = await app.launch({ env: { SESSION_IDLE_SECONDS: '3' } });
  const a = await app.as('intake', '/patients/new', s);
  await a.page.getByLabel('Last name').fill('Leftover');
  await a.page.waitForTimeout(3600);
  await fillPatient(a.page, { first: 'Any', dob: '1990-05-05', phone: '202-555-0170' });
  await a.button('Save patient').click();
  await a.dialog().getByLabel('Username').fill(USERS.billing);
  await a.dialog().getByLabel('Password').fill(PASS);
  await a.dialog().getByRole('button', { name: 'Log in' }).click();
  await a.page.waitForTimeout(900);
  const open = await a.dialog().count();
  if (open) rec.note(`A dialog is open: ${await a.dialog().locator('h2').first().innerText()}`);
  rec.is('Screen after login as Billing User', await a.h1('Dashboard'), 'Dashboard');
  rec.is('Address', new URL(a.page.url()).pathname, '/');
  rec.is('Dialogs still open', open, 0);
  rec.is('Menu', await a.menu(), menuFor('billing'));
  await rec.shot(a.page, 'Screen after a different user logged in');
  const b = await app.as('intake', '/patients/new', s);
  await fillPatient(b.page, { first: 'Any', last: 'Leftover', dob: '1990-05-05', phone: '202-555-0170' });
  await b.page.waitForTimeout(3600);
  await b.button('Save patient').click();
  await b.dialog().getByLabel('Username').fill(USERS.intake2);
  await b.dialog().getByLabel('Password').fill(PASS);
  await b.dialog().getByRole('button', { name: 'Log in' }).click();
  await b.page.waitForTimeout(900);
  rec.is('Same role, other user: screen, user, dialogs', [await b.h1('Dashboard'), await b.page.locator('.who strong').innerText(), await b.dialog().count()], ['Dashboard', 'Caspian Reedley', 0]);
});
tc('AUT-09', async (app, rec) => {
  const p = await app.guest();
  await signIn(p, 'dorian.kettle', PASS);
  rec.has('Login of the inactive account', await alertText(p), 'not correct');
  const c = await app.as('intake2', '/patients');
  const admin = await app.as('admin', '/users');
  const row = admin.page.getByRole('row', { name: /Caspian Reedley/ });
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await confirm(admin, 'Confirm');
  await row.getByText('Inactive').waitFor();
  rec.note('Caspian Reedley: account state "Inactive"');
  await c.link('Referrals').click();
  await c.dialog().waitFor();
  rec.is('Open session of Caspian after the next action', await c.dialog().locator('h2').innerText(), 'Your session has ended');
  rec.is('Referral rows shown', await c.page.locator('tbody tr').count(), 0);
  await row.getByRole('button', { name: 'Activate' }).click();
  await confirm(admin, 'Confirm');
  await row.getByText('Active', { exact: true }).waitFor();
  const again = await app.guest();
  await signIn(again, USERS.intake2, PASS);
  await again.getByRole('heading', { name: 'Dashboard' }).waitFor();
  rec.note('After activation the login succeeds');
});
tc('USR-01', async (app, rec) => {
  const a = await app.as('admin', '/users');
  const row = a.page.getByRole('row', { name: /Rowan Tilbury/ });
  rec.is('Controls on the own row', await row.locator('button, select').count(), 0);
  const role = await a.send('PATCH', '/users/8', { role: 'manager' });
  const off = await a.send('PATCH', '/users/8', { active: false });
  rec.is('Direct requests: role change, deactivation', [role.status, off.status], [409, 409]);
  rec.has('Message', role.body.message, 'cannot change your own role');
  rec.is('Own role afterwards', (await a.send('GET', '/me')).body.user.role, 'admin');
});

const SCREENS: [string, string[], string][] = [
  ['/patients', ['Patients: view'], 'V'], ['/patients/new', ['Patients: create and edit'], 'F'], ['/patients/WF-10001', ['Patients: view'], 'V'], ['/patients/WF-10001/edit', ['Patients: create and edit'], 'F'],
  ['/referrals', ['Referrals: view'], 'V'], ['/referrals/new', ['Referrals: create, edit, resubmit, withdraw'], 'F'], ['/referrals/REF-1027', ['Referrals: view'], 'V'], ['/approvals', ['Referrals: approve and reject'], 'F'],
  ['/schedule', ['Schedule'], 'V'], ['/schedule/book', ['Schedule'], 'F'], ['/insurance', ['Insurance: policy details'], 'V'], ['/reports', ['Report: referral status', 'Report: appointments', 'Report: insurance'], 'V'], ['/users', ['Users'], 'F'], ['/audit', ['Audit log'], 'V'],
];
tc('RB-01', async (app, rec) => {
  for (const who of SIX) {
    const a = await app.as(who, '/');
    rec.is(`${NAME[who]}: menu`, await a.menu(), menuFor(who));
    const opened: string[] = []; const refused: string[] = [];
    for (const [path] of SCREENS) { await a.open(path); ((await a.h1()) === 'You do not have access' ? refused : opened).push(path); }
    rec.is(`${NAME[who]}: screens refused`, refused, SCREENS.filter(([, areas, need]) => !areas.some((x) => (need === 'V' ? level(x, who) !== '–' : level(x, who) === 'F'))).map(([p]) => p));
    if (who === 'billing') { await a.open('/schedule'); await rec.shot(a.page, 'Billing User opens the schedule address'); }
  }
});
tc('RB-02', async (app, rec) => {
  const a = await app.as('billing', '/patients/WF-10003');
  rec.is('Record', await a.h1('Ines Quillfeather'), 'Ines Quillfeather');
  const text = await a.page.getByRole('region', { name: 'Insurance' }).innerText();
  rec.note(`Insurance section: ${text.replace(/\s+/g, ' ')}`);
  for (const part of ['Lanternway Benefits', 'LWB5520917', '1 Jan 2026', '30 Jun 2027', 'Verified']) rec.is(`Shows "${part}"`, text.includes(part), true);
  await rec.shot(a.page, 'Insurance details as Billing User');
});
const NOTE = 'NOTE-MARKER-7731'; const REASON = 'travels from another state';
const found = (text: string) => [NOTE, REASON].filter((m) => text.includes(m));
tc('RB-03', async (app, rec) => {
  const a = await app.as('billing');
  const received: string[] = [];
  a.page.on('response', async (r) => { if (r.url().includes('/api/')) received.push(await r.text().catch(() => '')); });
  await a.open('/referrals/REF-1014');
  await a.page.waitForTimeout(300);
  rec.is('Referral page: clinical texts found', found(await a.text()), []);
  rec.is('Data received by the page: clinical texts found', found(received.join()), []);
  await rec.shot(a.page, 'REF-1014 as Billing User: no clinical notes section');
  await a.open(`/referrals?search=${NOTE}`);
  rec.has('Search for the marker', await a.text(), 'No referral matches');
  await a.open('/referrals');
  const [file] = await Promise.all([a.page.waitForEvent('download'), a.link(/Export CSV/).click()]);
  rec.note(`Export file: ${file.suggestedFilename()}`);
  const list = await a.export('/referrals/export.csv');
  rec.is('Referral list export: columns', list.header, ['referral', 'patient', 'patient_number', 'source', 'referring_provider', 'programme', 'facility', 'priority', 'received_date', 'status', 'assigned_clinician']);
  rec.is('Referral list export: clinical texts found', found(list.raw), []);
  await a.open('/referrals/REF-1014'); await a.page.emulateMedia({ media: 'print' });
  rec.is('Print view: clinical texts found', found(await a.page.locator('body').innerText()), []);
  await a.page.emulateMedia({ media: 'screen' });
  await a.open('/reports?type=referrals');
  rec.is('Referral report on screen: clinical texts found', found(await a.text()), []);
  rec.is('Referral report export: clinical texts found', found((await a.export('/reports/referrals/export.csv')).raw), []);
  await rec.shot(a.page, 'Referral report as Billing User');
  const c = await app.as('clinician');
  rec.is('Control: clinical texts in the Clinician export', found((await c.export('/referrals/export.csv')).raw), [NOTE, REASON]);
}, { timeout: 240_000 });
tc('RB-04', async (app, rec) => {
  const a = await app.as('billing', '/referrals');
  const m = await app.as('manager');
  const before = JSON.stringify((await m.send('GET', '/referrals/REF-1027')).body);
  const controls = async () => { const c: string[] = []; for (const n of ['New referral', 'Edit details', 'Approve', 'Reject', 'Withdraw']) if (await a.page.getByRole('link', { name: n }).or(a.page.getByRole('button', { name: n })).count()) c.push(n); return c; };
  rec.is('Controls on the list', await controls(), []);
  await a.open('/referrals/REF-1027');
  rec.is('Controls on the referral', await controls(), []);
  const codes: Record<string, number> = {};
  codes.create = (await a.send('POST', '/referrals', REF_BODY)).status;
  codes.edit = (await a.send('PUT', '/referrals/REF-1027', { ...REF_BODY, version: 1 })).status;
  for (const x of ['approve', 'reject', 'withdraw']) codes[x] = (await a.send('POST', `/referrals/REF-1027/actions/${x}`, { reason: 'Sent directly for a test.' })).status;
  rec.is('Direct requests', codes, { create: 403, edit: 403, approve: 403, reject: 403, withdraw: 403 });
  rec.is('Referral unchanged', JSON.stringify((await m.send('GET', '/referrals/REF-1027')).body) === before, true);
  rec.is('Number of referrals', (await m.send('GET', '/referrals')).body.total, 32);
});
tc('RB-05', async (app, rec) => {
  const t = await app.as('manager2', '/referrals/REF-1027');
  const admin = await app.as('admin', '/users');
  await admin.page.getByLabel('Role of Tobias Wexcombe').selectOption('billing');
  await confirm(admin, 'Confirm');
  rec.note(`Administrator message: ${await admin.toast()}`);
  await t.button('Approve').click();
  await t.dialog().getByRole('button', { name: 'Approve', exact: true }).click();
  await t.page.waitForTimeout(900);
  const m = await app.as('manager');
  rec.is('Status of REF-1027 after Approve in the open page', (await m.send('GET', '/referrals/REF-1027')).body.status_label, 'Pending approval');
  await rec.shot(t.page, 'Open page after the role change');
  if (await t.dialog().count()) await t.page.keyboard.press('Escape');
  await t.page.goto(`${t.url}/patients`); await t.page.locator('h1').waitFor(); await t.page.waitForTimeout(300);
  rec.is('Role label', await t.page.locator('.who span').first().innerText(), 'Billing User');
  rec.is('Menu', await t.menu(), menuFor('billing'));
});
tc('RB-06', async (app, rec) => {
  const a = await app.as('viewer');
  const m = await app.as('manager'); const b = await app.as('billing');
  const snap = async () => { const r = []; for (const p of ['WF-10001', 'WF-10009', 'WF-10013']) r.push((await m.send('GET', `/patients/${p}`)).text); for (const x of ['REF-1027', 'REF-1012']) r.push((await m.send('GET', `/referrals/${x}`)).text); r.push((await b.send('GET', '/insurance?patient=WF-10001')).text); return r.join('|'); };
  const before = await snap();
  const offered: string[] = [];
  for (const path of ['/patients', '/patients/WF-10001', '/referrals', '/referrals/REF-1027', '/referrals/REF-1012', '/schedule']) {
    await a.open(path);
    for (const n of await a.page.locator('#content').getByRole('button').or(a.page.locator('#content a.btn')).allInnerTexts()) if (/^(new|edit|book|approve|reject|withdraw|assign|change|log document|save|add|correct|reschedule|cancel|restrict|record|admit|discharge)\b/i.test(n.trim())) offered.push(`${path}: ${n}`);
  }
  rec.is('Controls that change data', offered, []);
  const requests: [string, string][] = [['POST', '/patients'], ['PUT', '/patients/WF-10001'], ['POST', '/patients/WF-10001/restriction'], ['POST', '/patients/WF-10001/consents'], ['POST', '/consents/1/withdraw'], ['POST', '/patients/WF-10001/policies'], ['PUT', '/policies/1'], ['POST', '/policies/1/status'], ['POST', '/referrals'], ['PUT', '/referrals/REF-1027'], ['POST', '/referrals/REF-1027/clinician'], ['POST', '/referrals/REF-1027/documents'], ['POST', '/referrals/REF-1027/notes'], ['POST', '/appointments'], ['POST', '/appointments/8/reschedule'], ['POST', '/appointments/8/cancel'], ['POST', '/referrals/REF-1019/funding'], ['PATCH', '/users/2'], ['POST', '/admin/reset'], ...['approve', 'reject', 'resubmit', 'withdraw', 'admit', 'discharge'].map((x) => ['POST', `/referrals/REF-1027/actions/${x}`] as [string, string])];
  const codes = []; for (const [method, path] of requests) codes.push((await a.send(method, path, { ...PATIENT_BODY, ...REF_BODY, version: 1, reason: 'Sent directly for a test.' })).status);
  rec.is(`Answers to ${requests.length} changing requests`, [...new Set(codes)], [403]);
  rec.is('Records unchanged', (await snap()) === before, true);
});
tc('RB-07', async (app, rec) => {
  const i = await app.as('intake', '/referrals/REF-1024/edit');
  await i.page.getByLabel('Reason for referral').fill('REASON-MARKER-4410 updated text');
  await i.button('Save changes').click();
  await landed(i.page, /REF-1024$/);
  await i.page.getByText('Edited').first().waitFor();
  const own = await i.page.getByRole('region', { name: 'History' }).innerText();
  rec.is('History of the Intake Coordinator shows new and old text', [own.includes('REASON-MARKER-4410'), own.includes('contact details incomplete')], [true, true]);
  for (const who of ['viewer', 'billing'] as const) {
    const a = await app.as(who, '/referrals/REF-1024');
    const page = await a.text(); const data = (await a.send('GET', '/referrals/REF-1024')).text + (await a.send('GET', '/patients/WF-10025')).text + (await a.send('GET', '/referrals?search=REF-1024')).text;
    rec.is(`${NAME[who]}: protected texts on the page`, ['REASON-MARKER-4410', 'contact details incomplete', 'referral letter is missing'].filter((x) => page.includes(x)), []);
    rec.is(`${NAME[who]}: protected texts in the received data`, ['REASON-MARKER-4410', 'contact details incomplete', 'referral letter is missing'].filter((x) => data.includes(x)), []);
    rec.is(`${NAME[who]}: history still lists the rejection`, /Rejected/.test(await a.page.getByRole('region', { name: 'History' }).innerText()), true);
    if (who === 'viewer') await rec.shot(a.page, 'REF-1024 as Records Viewer');
  }
});
tc('RB-10', async (app, rec) => {
  const text = 'Patient was taken to hospital.';
  const i = await app.as('intake', '/referrals/REF-1018');
  await i.button('Cancel booking').click(); await confirm(i, 'Cancel appointment', text);
  await i.page.getByRole('region', { name: 'Appointments' }).getByText('Cancelled').waitFor();
  rec.is('Intake Coordinator sees the reason', (await i.page.getByRole('region', { name: 'Appointments' }).innerText()).includes(text), true);
  const v = await app.as('viewer'); const shown: string[] = [];
  for (const path of ['/referrals/REF-1018', '/patients/WF-10023', '/schedule?week=2026-12-21&cancelled=show']) { await v.open(path); await v.page.getByText(/Cancelled|cancelled/).first().waitFor(); if ((await v.text()).includes('hospital')) shown.push(path); }
  await v.page.locator('.appt.cancelled').click(); if ((await v.dialog().innerText()).includes('hospital')) shown.push('schedule dialog');
  await rec.shot(v.page, 'Cancelled appointment as Records Viewer');
  rec.is('Places that show the reason to the Records Viewer', shown, []);
  const data: string[] = []; for (const path of ['/referrals/REF-1018', '/patients/WF-10023', '/appointments', '/reports/appointments', '/reports/appointments/export.csv']) if ((await v.send('GET', path)).text.includes('hospital')) data.push(path);
  rec.is('Data that contains the reason', data, []);
});
tc('RB-08', async (app, rec) => {
  const a = await app.as('admin');
  for (const path of ['/patients', '/patients/WF-10001', '/referrals', '/referrals/REF-1027', '/schedule', '/insurance', '/reports', '/approvals']) { await a.open(path); rec.is(path, await a.h1('You do not have access'), 'You do not have access'); }
  const codes = []; for (const path of ['/patients', '/patients/WF-10001', '/referrals', '/referrals/REF-1027', '/referrals/export.csv', '/appointments', '/insurance', '/reports/referrals', '/reports/appointments', '/reports/insurance', '/approvals', '/lookups']) codes.push((await a.send('GET', path)).status);
  rec.is('Direct requests', [...new Set(codes)], [403]);
});
const REQUESTS: [string, string, string, string][] = [
  ['GET', '/dashboard', 'Dashboard (role-specific)', 'V'], ['GET', '/lookups', 'Patients: view', 'V'], ['GET', '/bookable-referrals', 'Schedule', 'F'], ['POST', '/referrals/REF-1019/funding', 'Referrals: change funding after approval', 'F'], ['GET', '/patients', 'Patients: view', 'V'], ['GET', '/patients/WF-10001', 'Patients: view', 'V'], ['POST', '/patients', 'Patients: create and edit', 'F'], ['PUT', '/patients/WF-10001', 'Patients: create and edit', 'F'],
  ['POST', '/patients/WF-10001/restriction', 'Patients: set restricted flag', 'F'], ['POST', '/patients/WF-10001/consents', 'Consent records', 'F'], ['POST', '/consents/1/withdraw', 'Consent records', 'F'],
  ['GET', '/referrals', 'Referrals: view', 'V'], ['GET', '/referrals/REF-1027', 'Referrals: view', 'V'], ['GET', '/referrals/export.csv', 'Referral list export', 'V'], ['POST', '/referrals', 'Referrals: create, edit, resubmit, withdraw', 'F'], ['PUT', '/referrals/REF-1027', 'Referrals: create, edit, resubmit, withdraw', 'F'], ['POST', '/referrals/REF-1027/clinician', 'Referrals: create, edit, resubmit, withdraw', 'F'],
  ['POST', '/referrals/REF-1027/actions/withdraw', 'Referrals: create, edit, resubmit, withdraw', 'F'], ['POST', '/referrals/REF-1011/actions/resubmit', 'Referrals: create, edit, resubmit, withdraw', 'F'], ['POST', '/referrals/REF-1011/actions/approve', 'Referrals: approve and reject', 'F'], ['POST', '/referrals/REF-1027/actions/reject', 'Referrals: approve and reject', 'F'],
  ['POST', '/referrals/REF-1014/actions/admit', 'Referrals: admit and discharge', 'F'], ['POST', '/referrals/REF-1005/actions/discharge', 'Referrals: admit and discharge', 'F'], ['POST', '/referrals/REF-1027/documents', 'Document register', 'F'], ['POST', '/referrals/REF-1027/notes', 'Clinical notes', 'F'], ['GET', '/approvals', 'Referrals: approve and reject', 'F'],
  ['GET', '/appointments', 'Schedule', 'V'], ['POST', '/appointments', 'Schedule', 'F'], ['POST', '/appointments/11/reschedule', 'Schedule', 'F'], ['POST', '/appointments/11/cancel', 'Schedule', 'F'],
  ['GET', '/insurance', 'Insurance: policy details', 'V'], ['POST', '/patients/WF-10001/policies', 'Insurance: policy details', 'F'], ['PUT', '/policies/1', 'Insurance: policy details', 'F'], ['POST', '/policies/1/status', 'Insurance: verification status', 'F'],
  ['GET', '/reports/referrals', 'Report: referral status', 'V'], ['GET', '/reports/appointments', 'Report: appointments', 'V'], ['GET', '/reports/insurance', 'Report: insurance', 'V'], ['GET', '/reports/referrals/export.csv', 'Report: referral status', 'V'], ['GET', '/reports/appointments/export.csv', 'Report: appointments', 'V'],
  ['GET', '/users', 'Users', 'F'], ['PATCH', '/users/2', 'Users', 'F'], ['GET', '/audit', 'Audit log', 'V'], ['POST', '/admin/reset', 'Reset demonstration data', 'F'],
];
tc('RB-09', async (app, rec) => {
  const wrong: string[] = []; let allowed = 0; let refused = 0;
  for (const who of SIX) {
    const a = await app.as(who);
    for (const [method, path, area, need] of REQUESTS) {
      const r: Answer = await a.send(method, path, method === 'GET' ? undefined : {});
      const may = need === 'V' ? level(area, who) !== '–' : level(area, who) === 'F';
      if (may) allowed++; else refused++;
      if (may === (r.status === 403) || r.status >= 500 || r.status === 401) wrong.push(`${NAME[who]} ${method} ${path}: ${r.status}`);
    }
  }
  rec.note(`${REQUESTS.length} request types sent as 6 roles: ${allowed} combinations permitted by the matrix, ${refused} not permitted`);
  rec.is('Differences from the matrix', wrong, []);
  const p = await app.guest(); const codes = [];
  for (const [method, path] of REQUESTS) codes.push((await p.context().request.fetch(`${app.url}/api${path}`, { method, data: method === 'GET' ? undefined : {}, headers: { 'X-Wrenfield': '1' } })).status());
  rec.is('Without login', [...new Set(codes)], [401]);
});

// Consent restriction
const HIDDEN = ['Brackenridge', 'WF-10014', 'REF-1023'];
tc('CON-01', async (app, rec) => {
  const m = await app.as('manager'); const all = (await m.send('GET', '/dashboard')).body.referralTotal;
  for (const who of ['billing', 'viewer'] as const) {
    const a = await app.as(who);
    const surfaces: Record<string, string> = {};
    for (const term of HIDDEN) for (const list of ['patients', 'referrals']) surfaces[`${list} search ${term}`] = (await a.send('GET', `/${list}?search=${term}`)).body.total;
    rec.is(`${NAME[who]}: search results`, [...new Set(Object.values(surfaces))], [0]);
    let texts = (await a.send('GET', '/referrals/export.csv')).text + (await a.send('GET', '/reports/referrals')).text + (await a.send('GET', '/reports/referrals/export.csv')).text;
    texts += who === 'billing' ? (await a.send('GET', '/insurance?search=Brackenridge')).text + (await a.send('GET', '/reports/insurance/export.csv')).text : (await a.send('GET', '/reports/appointments')).text;
    rec.is(`${NAME[who]}: found in reports, exports and insurance`, HIDDEN.filter((h) => texts.includes(h)), []);
    await a.open('/');
    const count = Number(/(\d+) in total/.exec(await a.text())![1]);
    rec.is(`${NAME[who]}: dashboard total (Admissions Manager: ${all})`, count, who === 'billing' ? 29 : 28);
    for (const path of ['/patients', '/referrals', ...(who === 'billing' ? ['/insurance'] : [])]) { let text = ''; await a.open(path); for (let page = 1; ; page++) { text += await a.text(); const next = a.button('Next'); if (!(await next.count()) || await next.isDisabled()) break; await next.click(); await a.page.waitForTimeout(350); } rec.is(`${NAME[who]}: found on the pages of ${path}`, HIDDEN.filter((h) => text.includes(h)), []); }
    await a.open('/patients/WF-10014'); const one = await a.h1(); if (who === 'billing') await rec.shot(a.page, 'Restricted record at its direct address');
    await a.open('/referrals/REF-1023');
    rec.is(`${NAME[who]}: direct addresses`, [one, await a.h1()], ['Record not available', 'Record not available']);
  }
  const v = await app.as('viewer', '/schedule?week=2026-11-23'); await m.open('/schedule?week=2026-11-23');
  rec.is('Appointment of WF-10024 in the week of 24 November: Admissions Manager, Records Viewer', [(await m.text()).includes('Stonecroft'), (await v.text()).includes('Stonecroft')], [true, false]);
  rec.is('Appointment report of the Records Viewer contains REF-1010', (await v.send('GET', '/reports/appointments')).text.includes('REF-1010'), false);
});
tc('CON-02', async (app, rec) => {
  const b = await app.as('billing', '/reports?type=referrals&status=pending');
  await b.button('Save filters').click(); await b.dialog().getByLabel('Name').fill('Pending referrals'); await confirm(b, 'Save');
  await b.page.getByRole('button', { name: 'Pending referrals' }).waitFor();
  rec.is('Report before the withdrawal contains REF-1026', (await b.text()).includes('REF-1026'), true);
  await b.open('/patients/WF-10009');
  rec.is('Record before the withdrawal', await b.h1('Tabitha Winterbourne'), 'Tabitha Winterbourne');
  const i = await app.as('intake', '/patients/WF-10009');
  await i.button('Withdraw').click();
  await confirm(i, 'Withdraw consent');
  rec.has('Withdrawal without a reason', await i.dialog().locator('.error').innerText(), 'required');
  await confirm(i, 'Withdraw consent', 'Patient asked to stop sharing.');
  await i.dialog().waitFor({ state: 'detached' });
  await i.page.getByText('Withdrawn', { exact: true }).waitFor();
  rec.note('Consent state for the Intake Coordinator: Withdrawn');
  await b.page.reload(); await b.page.locator('h1').waitFor();
  await b.page.getByRole('heading', { level: 1, name: /Record|Tabitha/ }).waitFor();
  rec.is('Open record after reload', await b.h1('Record not available'), 'Record not available');
  await b.open('/reports?type=referrals');
  await b.button('Pending referrals').click();
  await b.page.waitForURL(/saved=/); await b.page.waitForTimeout(500);
  const id = new URL(b.page.url()).searchParams.get('saved');
  rec.is('Saved report on screen contains REF-1026', (await b.text()).includes('REF-1026'), false);
  await rec.shot(b.page, 'Saved report after the withdrawal');
  rec.is('Saved report export contains REF-1026', (await b.export(`/reports/referrals/export.csv?status=pending&saved=${id}`)).raw.includes('REF-1026'), false);
});
tc('CON-03', async (app, rec) => {
  const out: Record<string, string> = {};
  for (const who of ['billing', 'viewer', 'clinician'] as const) { const a = await app.as(who, '/patients/WF-10009'); out[NAME[who]] = await a.h1(); }
  rec.is('Page shown', out, { 'Billing User': 'Tabitha Winterbourne', 'Records Viewer': 'Record not available', Clinician: 'Tabitha Winterbourne' });
});
tc('CON-04', async (app, rec) => {
  const b = await app.as('billing', '/patients/WF-10020'); const today = await b.h1();
  await b.open('/patients/WF-10024');
  rec.is('Billing User: consent ends today, consent ended yesterday', [today, await b.h1()], ['Thaddeus Nightjar', 'Record not available']);
  const i = await app.as('intake', '/patients/WF-10020');
  const state = async () => (await i.page.getByRole('region', { name: 'Consent' }).locator('.rows').innerText()).replace(/\s+/g, ' ');
  const a = await state(); await rec.shot(i.page, 'Consent on its last valid day', { full: true }); await i.open('/patients/WF-10024'); const c = await state();
  rec.has('WF-10020', a, 'Active'); rec.has('WF-10024', c, 'Expired');
});
tc('CON-05', async (app, rec) => {
  const i = await app.as('intake', '/patients/WF-10014');
  await i.button('Record consent').click();
  const d = i.dialog();
  const fill = async (role: boolean, from: string, to: string, method: string) => { const box = d.getByLabel('Billing User'); if ((await box.isChecked()) !== role) await box.click(); await d.getByLabel('Granted on').fill(from); await d.getByLabel('Expires on').fill(to); await d.getByLabel('How it was obtained').selectOption(method); await d.getByRole('button', { name: 'Save consent' }).click(); await i.page.waitForTimeout(350); return (await d.count()) ? (await d.locator('.error').allInnerTexts()).join(' | ') : 'saved'; };
  rec.has('No role', await fill(false, '2026-12-14', '2026-12-31', 'Signed form'), 'at least one role');
  rec.has('Granted tomorrow', await fill(true, '2026-12-15', '2026-12-31', 'Signed form'), 'cannot be in the future');
  rec.has('Expiry before granted date', await fill(true, '2026-12-14', '2026-12-13', 'Signed form'), 'cannot be before');
  rec.has('No method', await fill(true, '2026-12-14', '2026-12-31', ''), 'how the consent was obtained');
  await rec.shot(i.page, 'Consent form validation');
  rec.is('Expiry equal to granted date', await fill(true, '2026-12-14', '2026-12-14', 'Signed form'), 'saved');
  await i.page.getByText('Active', { exact: true }).waitFor(); rec.note('State on the same day: Active');
});
tc('CON-06', async (app, rec) => {
  const i = await app.as('intake', '/patients/WF-10024');
  const controls = async () => (await i.page.getByRole('region', { name: 'Consent' }).getByRole('button').allInnerTexts());
  const expired = await controls(); await i.open('/patients/WF-10016');
  rec.is('Controls for the expired and the withdrawn consent', [expired, await controls()], [['Record consent'], ['Record consent']]);
  const r = await i.send('POST', '/consents/4/withdraw', { reason: 'Direct request.' });
  rec.is('Withdrawal of the expired consent', `${r.status}: ${r.body.message}`, '409: Only an active consent can be withdrawn.');
  await i.button('Record consent').click(); const d = i.dialog();
  await d.getByLabel('Billing User').check(); await d.getByLabel('Granted on').fill('2026-12-14'); await d.getByLabel('Expires on').fill('2026-12-31'); await d.getByLabel('How it was obtained').selectOption('In person'); await d.getByRole('button', { name: 'Save consent' }).click(); await d.waitFor({ state: 'detached' });
  await i.page.getByText('Active', { exact: true }).waitFor();
  rec.is('States listed', await i.page.getByRole('region', { name: 'Consent' }).locator('.badge').allInnerTexts(), ['Active', 'Withdrawn']);
  const b = await app.as('billing', '/patients/WF-10016');
  rec.is('Billing User opens the record', await b.h1('Desmond Oakhollow'), 'Desmond Oakhollow');
});
tc('CON-07', async (app, rec) => {
  const m = await app.as('manager', '/patients/WF-10003'); const b = await app.as('billing');
  const search = async () => { await b.open('/patients?search=quillfeather'); return total(b).catch(() => 0); };
  await m.button('Restrict record').click(); await confirm(m, 'Restrict record');
  rec.has('Without a reason', await m.dialog().locator('.error').innerText(), 'required');
  await confirm(m, 'Restrict record', 'Requested by the patient in writing.'); await m.dialog().waitFor({ state: 'detached' });
  await m.button('Remove restriction').waitFor();
  rec.has('Mark on the record', await m.page.locator('.eyebrow').innerText(), 'Restricted'); await rec.shot(m.page, 'Record marked as restricted');
  rec.is('Billing User search while restricted', await search(), 0);
  await m.button('Remove restriction').click(); await confirm(m, 'Remove restriction', 'Request withdrawn by the patient.'); await m.dialog().waitFor({ state: 'detached' });
  rec.is('Billing User search after removal', await search(), 1);
  const i = await app.as('intake', '/patients/WF-10003');
  rec.is('Control for the Intake Coordinator', await i.button('Restrict record').count(), 0);
  rec.is('Direct request of the Intake Coordinator', (await i.send('POST', '/patients/WF-10003/restriction', { restricted: true, reason: 'Sent directly for a test.' })).status, 403);
});
tc('CON-08', async (app, rec) => {
  const b = await app.as('billing', '/patients/WF-10014'); const one = await b.text(); await b.open('/patients/WF-99999'); const two = await b.text();
  rec.is('Pages are identical', one === two, true); rec.note(`Text of both pages: ${one.replace(/\s+/g, ' ')}`);
  for (const [a, x] of [['/patients/WF-10014', '/patients/WF-99999'], ['/referrals/REF-1023', '/referrals/REF-9999'], ['/referrals?search=REF-1023', '/referrals?search=REF-9999']]) {
    const r = await b.send('GET', a); const u = await b.send('GET', x);
    rec.is(`${a} answers like ${x}`, `${r.status} ${r.text}` === `${u.status} ${u.text}`, true);
  }
  const p = await b.send('GET', '/patients/WF-10014'); rec.note(`Answer: ${p.status} ${p.body.message}`);
});
tc('CON-09', async (app, rec) => {
  const i = await app.as('intake', '/patients/WF-10009'); const d = i.dialog();
  const record = async (role: string) => { await i.button('Record consent').click(); await d.getByLabel(role).check(); await d.getByLabel('Granted on').fill('2026-12-14'); await d.getByLabel('Expires on').fill('2027-06-30'); await d.getByLabel('How it was obtained').selectOption('Signed form'); await d.getByRole('button', { name: 'Save consent' }).click(); await i.page.waitForTimeout(500); if (!(await d.count())) return 'saved'; const e = (await d.locator('.error').allInnerTexts()).join(' '); await i.page.keyboard.press('Escape'); await d.waitFor({ state: 'detached' }); return e; };
  rec.has('Second consent for the Billing User', await record('Billing User'), 'already an active consent for Billing User until 2027-03-31'); rec.is('Consent for the Records Viewer', await record('Records Viewer'), 'saved');
  await i.page.locator('.rows li', { hasText: '31 Mar 2027' }).getByRole('button', { name: 'Withdraw' }).click(); await confirm(i, 'Withdraw consent', 'Patient asked to stop sharing.'); await d.waitFor({ state: 'detached' });
  const b = await app.as('billing', '/patients/WF-10009'); rec.is('Billing User after the withdrawal', await b.h1('Record not available'), 'Record not available'); await i.page.waitForTimeout(400); rec.is('New consent for the Billing User', await record('Billing User'), 'saved');
});
tc('RB-11', async (app, rec) => {
  const SECTION: [string, string, 'patient' | 'referral', string][] = [['Insurance: policy details', 'policies', 'patient', 'Insurance'], ['Consent records', 'consents', 'patient', 'Consent'], ['Schedule', 'appointments', 'patient', 'Appointments'], ['Insurance: verification status', 'insurance', 'referral', ''], ['Schedule', 'appointments', 'referral', 'Appointments'], ['Document register', 'documents', 'referral', 'Document register'], ['Clinical notes', 'notes', 'referral', 'Clinical notes'], ['Reason for referral', 'reason', 'referral', '']];
  for (const who of FIVE) {
    const a = await app.as(who); const data = { patient: (await a.send('GET', '/patients/WF-10003')).body, referral: (await a.send('GET', '/referrals/REF-1014')).body };
    await a.open('/patients/WF-10003'); const p = await a.page.locator('.section h2').allInnerTexts(); await a.open('/referrals/REF-1014'); const r = await a.page.locator('.section h2').allInnerTexts(); const facts = await a.page.locator('.facts').first().innerText(); const page = await a.text();
    const contained: string[] = []; const shown: string[] = []; const allowed: string[] = [];
    for (const [area, key, where, heading] of SECTION) { const name = `${where} ${key}`; if (level(area, who) !== '–') allowed.push(name); if (key in data[where]) contained.push(name); if (heading ? (where === 'patient' ? p : r).includes(heading) : key === 'insurance' ? /\nInsurance\n(Verified|Pending)/.test(facts) : page.includes('Reason for referral')) shown.push(name); }
    rec.is(`${NAME[who]}: sections in the data`, contained, allowed); rec.is(`${NAME[who]}: sections on the page`, shown, allowed);
  }
});
void act;
