import { landed, act, alertText, confirm, fillPatient, fillReferral, NAME, parseCsv, PATIENT, PATIENT_BODY, REFERRAL, REF_BODY, refs, saveReferral, tc, total, type Person } from './harness.ts';
void parseCsv;

const savePatient = async (a: Person) => { await a.button('Save patient').click(); await a.page.waitForTimeout(350); };
const newPatientSaved = async (a: Person) => { await a.button('Save patient').click(); await landed(a.page, /\/patients\/WF-\d+$/); await a.page.locator('.facts').first().waitFor(); };
const facts = async (a: Person, term: string) => (await a.page.locator('.facts > div', { has: a.page.locator('dt', { hasText: term }) }).locator('dd').first().innerText()).trim();

tc('PAT-01', async (app, rec) => {
  const a = await app.as('intake', '/patients'); await a.link('New patient').click(); rec.is('Form', await a.h1('New patient'), 'New patient');
  await fillPatient(a.page, { first: 'Aurelia', last: 'ZZ-Test', dob: '1991-04-09', phone: '+1 (202) 555-0171', email: 'aurelia@example.com', address: '5 Invented Lane, Sampletown' });
  await newPatientSaved(a);
  rec.is('Record', await a.h1('Aurelia ZZ-Test'), 'Aurelia ZZ-Test');
  rec.has('Patient number', await a.page.locator('.eyebrow').innerText(), 'WF-10029');
  rec.is('Details', [await facts(a, 'Date of birth'), await facts(a, 'Contact phone'), await facts(a, 'Email'), await facts(a, 'Address')], ['9 Apr 1991 (age 35)', '(202) 555-0171', 'aurelia@example.com', '5 Invented Lane, Sampletown']);
  await rec.shot(a.page, 'New patient record');
  await a.open('/patients?search=zz-test'); rec.is('Search result', await total(a), 1);
});
tc('PAT-02', async (app, rec) => {
  const a = await app.as('intake', '/patients/new');
  const before = (await a.send('GET', '/patients')).body.total;
  const good = { first: 'Zelda', last: 'Testwell', dob: '1988-02-14', phone: '202-555-0160' };
  for (const [key, label] of [['first', 'First name'], ['last', 'Last name'], ['dob', 'Date of birth'], ['phone', 'Contact phone']] as const) {
    await a.open('/patients/new'); await fillPatient(a.page, { ...good, [key]: '' }); await savePatient(a);
    const saved = /WF-\d+$/.test(a.page.url());
    rec.is(`Without ${label.toLowerCase()}`, saved ? `saved as ${a.page.url().split('/').pop()}` : await a.fieldError(label), `${label} is required.`);
    if (key === 'phone') await rec.shot(a.page, 'Save without a contact phone');
  }
  await a.open('/patients/new'); await savePatient(a);
  const marked = []; for (const l of ['First name', 'Last name', 'Date of birth', 'Contact phone']) if (await a.fieldError(l)) marked.push(l);
  rec.is('Fields marked on the empty form', marked, ['First name', 'Last name', 'Date of birth', 'Contact phone']);
  await rec.shot(a.page, 'Validation messages on the empty patient form');
  const r = await a.send('POST', '/patients', { first_name: 'Direct', last_name: 'Request', dob: '1988-02-14', phone: '' });
  rec.is('Direct request without phone', r.status, 422);
  rec.is('Patients added', (await a.send('GET', '/patients')).body.total - before, 0);
});
tc('PAT-03', async (app, rec) => {
  const a = await app.as('intake');
  for (const last of ["O'Neill-Smith", 'José', 'St. Clair', 'L'.repeat(60)]) { await a.open('/patients/new'); await fillPatient(a.page, { ...PATIENT, last }); await newPatientSaved(a); rec.is(`Saved name for ${last.length > 20 ? '60 letters' : last}`, await a.h1(), `Zelda ${last}`); }
  for (const last of ['L'.repeat(61), 'Smith3', 'Smith@']) { await a.open('/patients/new'); await fillPatient(a.page, { ...PATIENT, last }); await savePatient(a); rec.yes(`Message for ${last.length > 20 ? '61 letters' : last}`, /at most 60|letters, spaces/.test(await a.fieldError('Last name')), await a.fieldError('Last name') || 'none, record saved', 'a message at the field'); }
});
tc('PAT-04', async (app, rec) => {
  const a = await app.as('intake'); let n = 0;
  for (const phone of ['2025550172', '202-555-0172', '(202) 555-0172', '202.555.0172', '+1 202 555 0172']) { await a.open('/patients/new'); await fillPatient(a.page, { ...PATIENT, dob: `1970-01-0${++n}`, phone }); await a.button('Save patient').click(); await landed(a.page, /WF-\d+$/).catch(async (e) => { if (!(await a.fieldError('Contact phone'))) throw e; }); rec.is(`"${phone}"`, /WF-\d+$/.test(a.page.url()) ? await facts(a, 'Contact phone') : `refused: ${await a.fieldError('Contact phone')}`, '(202) 555-0172'); }
  await a.open('/patients/new');
  for (const phone of ['202555017', '20255501721', '202-555-CALL']) { await fillPatient(a.page, { ...PATIENT, phone }); await savePatient(a); rec.is(`"${phone}"`, await a.fieldError('Contact phone'), 'Enter a 10-digit phone number.'); }
  for (const email of ['name@', 'name example.com']) { await fillPatient(a.page, { ...PATIENT, email }); await savePatient(a); rec.has(`Email "${email}"`, await a.fieldError('Email'), 'Enter an email address'); }
  await fillPatient(a.page, { ...PATIENT, email: 'name@example.com' }); await newPatientSaved(a); rec.is('Email "name@example.com"', await facts(a, 'Email'), 'name@example.com');
});
tc('PAT-05', async (app, rec) => {
  const a = await app.as('intake', '/patients/WF-10001'); await a.link('Edit details').click(); await a.page.getByLabel('Contact phone').waitFor();
  await a.page.getByLabel('Contact phone').fill(''); await savePatient(a); rec.is('Empty phone', await a.fieldError('Contact phone'), 'Contact phone is required.');
  await fillPatient(a.page, { phone: '202-555-0180', address: '99 New Street, Sampletown' }); await newPatientSaved(a);
  await a.page.getByText('Edited').first().waitFor();
  rec.is('Values', [await facts(a, 'Contact phone'), await facts(a, 'Address')], ['(202) 555-0180', '99 New Street, Sampletown']);
  const entry = a.page.locator('.history li').first(); const text = (await entry.innerText()).replace(/\s+/g, ' ');
  rec.note(`First history entry: ${text}`);
  rec.is('Names the user', text.includes('Imogen Fairweather'), true);
  rec.is('Changed fields listed', await entry.locator('.change').count(), 2);
  rec.is('Shows old values', [/2025550101|\(202\) 555-0101/.test(text), text.includes('17 Invented Lane')], [true, true]);
  await rec.shot(a.page, 'History with old and new values');
});
tc('PAT-06', async (app, rec) => {
  const a = await app.as('intake', '/patients/new'); await fillPatient(a.page, { first: 'Bram', last: 'Thistlewood', dob: '1971-07-29', phone: '202-555-0181' }); await a.button('Save patient').click(); await a.dialog().waitFor();
  rec.is('Warning', await a.dialog().locator('h2').innerText(), 'This patient may already exist');
  await a.button('Create a separate record').click(); rec.has('Without a reason', await a.dialog().locator('.error').innerText(), 'at least 10 characters');
  await a.dialog().locator('textarea').fill('Different person, checked by address.'); await a.button('Create a separate record').click(); await landed(a.page, /WF-\d+$/); await a.page.locator('.history li').first().waitFor();
  rec.has('New record', await a.page.locator('.eyebrow').innerText(), 'WF-10029');
  rec.has('History', (await a.page.locator('.history li').first().innerText()).replace(/\s+/g, ' '), 'Different person, checked by address.');
  rec.is('Patients with this name', (await a.send('GET', '/patients?search=thistlewood')).body.total, 2);
});
tc('PAT-07', async (app, rec) => {
  const a = await app.as('intake', '/patients');
  for (const term of ['quill', 'INES', 'Ines Quillfeather', '  quillfeather  ', 'WF-10003', '555-0103']) { await a.page.getByRole('searchbox').fill(term); await a.button('Search').click(); await a.page.waitForTimeout(350); rec.has(`"${term}"`, (await a.page.locator('tbody').innerText().catch(() => 'no rows')).replace(/\s+/g, ' ').slice(0, 60), 'Quillfeather, Ines'); }
  await a.page.getByRole('searchbox').fill('zzzz'); await a.button('Search').click(); await a.page.getByText('No patient matches.').waitFor(); rec.note('"zzzz": No patient matches.'); await rec.shot(a.page, 'Empty state of the patient search');
  await a.button('Clear filters').click(); await a.page.locator('tbody tr').first().waitFor(); rec.is('Total after clearing', await total(a), 28);
});
tc('PAT-08', async (app, rec) => {
  const a = await app.as('intake', '/patients'); const set = async (l: string, v: string) => { await a.page.getByLabel(l).selectOption(v); await a.page.waitForTimeout(350); };
  await set('Restricted', 'yes'); rec.is('Restricted patients', await total(a), 5); await set('Open referral', 'yes'); rec.is('Restricted with an open referral', await total(a), 5);
  await set('Open referral', 'no'); rec.is('Restricted without an open referral', await total(a).catch(() => 0), 0);
  await a.button('Clear filters').click(); await a.page.waitForTimeout(300); const sort = async () => { await a.button(/Date of birth/).click(); await a.page.waitForTimeout(350); return (await a.page.locator('tbody tr').first().innerText()).split('\t')[0].trim(); };
  rec.is('First row by date of birth, both directions', [await sort(), await sort()], ['Stillwater, Ambrose', 'Merriweather, Calliope']);
  const by = async (name: RegExp) => { const out: string[] = []; for (let k = 0; k < 2; k++) { await a.button(name).click(); await a.page.waitForTimeout(350); out.push((await a.page.locator('tbody tr').first().innerText()).split('\t').slice(0, 2).map((x) => x.replace('Restricted', '').trim()).join(' ')); } return out; };
  rec.is('First row by patient number', await by(/Patient number/), ['Larkspur, Odette WF-10001', 'Harrowgate, Quentin WF-10028']); rec.is('First row by name', await by(/^Name/), ['Applegarth, Rufus WF-10010', 'Wynterset, Alaric WF-10026']); rec.is('First row by last update', await by(/Last update/), ['Harrowgate, Quentin WF-10028', 'Millbrook, Seraphina WF-10027']);
  await a.button('Next').click(); await a.page.waitForTimeout(200); await a.button('Next').click(); await a.page.waitForTimeout(300); rec.has('Page', await a.page.locator('.pager > span').first().innerText(), 'page 3 of 3');
  await set('Restricted', 'yes'); rec.is('Rows after setting a filter on page 3', await a.page.locator('tbody tr').count(), 5);
});
tc('PAT-09', async (app, rec) => {
  const a = await app.as('intake', '/patients/WF-10001/edit'); const b = await app.as('intake2', '/patients/WF-10001/edit');
  await a.page.getByLabel('Contact phone').fill('202-555-0190'); await newPatientSaved(a); rec.is('User A', await facts(a, 'Contact phone'), '(202) 555-0190');
  await b.page.getByLabel('Address').fill('1 Lost Update Road'); await savePatient(b);
  const message = await alertText(b.page); rec.has('Message for user B', message, 'Imogen Fairweather changed this record'); await rec.shot(b.page, 'Conflict message for the second user');
  rec.is('Address in the form of user B', await b.page.getByLabel('Address').inputValue(), '1 Lost Update Road');
  await b.button('Load the current record').click(); await b.page.waitForTimeout(500); rec.has('Phone in the form after loading', await b.page.getByLabel('Contact phone').inputValue(), '555-0190');
  const p = (await b.send('GET', '/patients/WF-10001')).body; rec.is('Stored phone and address', [p.phone, p.address], ['(202) 555-0190', '17 Invented Lane, Sampletown']);
});
tc('PAT-10', async (app, rec) => {
  const text = '<img src=x onerror=alert(1)> and <b>bold</b>'; const a = await app.as('intake', '/patients/WF-10002/edit'); let boxes = 0; a.page.on('dialog', (d) => { boxes++; void d.dismiss(); });
  await a.page.getByLabel('Address').fill(text); await newPatientSaved(a); await a.page.getByText('Edited').first().waitFor();
  rec.is('Address on the record', await facts(a, 'Address'), text); rec.is('Text in the history', (await a.page.locator('.history li').first().innerText()).includes(text), true);
  rec.is('Message boxes, images, bold elements', [boxes, await a.page.locator('#content img').count(), await a.page.locator('#content b').count()], [0, 0, 0]); await rec.shot(a.page, 'Markup shown as plain text');
});

tc('PAT-11', async (app, rec) => {
  const a = await app.as('intake', '/patients/WF-10001/edit'); const change = async () => { await fillPatient(a.page, { first: 'Bram', last: 'Thistlewood', dob: '1971-07-29' }); await a.button('Save patient').click(); await a.page.waitForTimeout(500); };
  await change(); const open = await a.dialog().count(); await rec.shot(a.page, 'Editing WF-10001 into the name and date of birth of WF-10002');
  rec.is('Warning', open ? await a.dialog().locator('h2').innerText() : `none, page is ${await a.h1()}`, 'This patient may already exist'); rec.is('Link', await a.dialog().getByRole('link').getAttribute('href'), '/patients/WF-10002'); rec.is('Stored name', (await a.send('GET', '/patients/WF-10001')).body.last_name, 'Larkspur');
  await a.button('Back to the form').click(); await fillPatient(a.page, { first: 'Odette', last: 'Larkspur', dob: '1984-03-11', address: '4 Changed Lane' }); await newPatientSaved(a); rec.is('Only the address changed', [await a.h1('Odette Larkspur'), await facts(a, 'Address')], ['Odette Larkspur', '4 Changed Lane']);
  await a.open('/patients/WF-10001/edit'); await change(); await a.dialog().locator('textarea').fill('Different person, passport checked.'); await a.button('Keep as a separate record').click(); await landed(a.page, /WF-10001$/); await a.page.getByText('passport checked').waitFor(); rec.is('Saved with a reason', await a.h1('Bram Thistlewood'), 'Bram Thistlewood'); rec.has('Latest history entry', (await a.page.locator('.history li').first().innerText()).replace(/\s+/g, ' '), 'Different person, passport checked.');
});

const start = async (a: Person, patient: 'new' | string) => { await a.open('/referrals/new'); if (patient === 'new') await a.page.getByText('New patient', { exact: true }).click(); else { await a.page.getByLabel('Find patient').fill(patient); await a.page.getByRole('button', { name: /^Select/ }).first().click(); await a.page.locator('.chosen strong').waitFor(); } };
const trySave = async (a: Person) => { await a.button('Save referral').click(); await a.page.waitForTimeout(350); if (await a.page.locator('.notice.error').count()) return false; await landed(a.page, /REF-\d+$/); return true; };

tc('INT-01', async (app, rec) => {
  const a = await app.as('intake'); await start(a, 'new'); rec.is('Sections of the form', await a.page.locator('fieldset > legend').allInnerTexts(), ['Patient', 'Referral']);
  await fillPatient(a.page, PATIENT); await fillReferral(a.page, REFERRAL); await rec.shot(a.page, 'New referral with a new patient, before saving', { full: true });
  const ref = await saveReferral(a); rec.is('Status', await a.status(), 'Pending approval');
  rec.has('Created', await facts(a, 'Created'), 'Imogen Fairweather'); rec.has('Created on', await facts(a, 'Created'), '14 Dec 2026'); await rec.shot(a.page, 'Saved referral, pending approval');
  rec.is('Approve control for the Intake Coordinator', await a.button('Approve').count(), 0);
  const m = await app.as('manager', '/approvals'); rec.is(`${ref} in the approvals queue`, (await refs(m)).includes(ref), true);
});
tc('INT-02', async (app, rec) => {
  const a = await app.as('intake'); const missing: [string, () => Promise<unknown>][] = [
    ['Source type', () => a.page.getByLabel('Source type').selectOption('')], ['Referring provider', () => a.page.getByLabel('Referring provider').selectOption('')], ['Programme', () => a.page.getByLabel('Programme').selectOption('')], ['Facility', () => a.page.getByLabel('Facility').selectOption('')], ['Received date', () => a.page.getByLabel('Received date').fill('')], ['Reason for referral', () => a.page.getByLabel('Reason for referral').fill('')], ['Last name', () => a.page.getByLabel('Last name').fill('')], ['Date of birth', () => a.page.getByLabel('Date of birth').fill('')], ['Contact phone', () => a.page.getByLabel('Contact phone').fill('')]];
  for (const [label, clear] of missing) { await start(a, 'new'); await fillPatient(a.page, PATIENT); await fillReferral(a.page, REFERRAL); await clear(); const saved = await trySave(a); const e = await a.fieldError(label).catch(() => ''); rec.yes(`Without ${label.toLowerCase()}`, !saved && e !== '', saved ? 'saved' : e || 'no message at the field', 'refused with a message at the field'); }
  await rec.shot(a.page, 'Referral refused because of a missing phone number');
  const r = await a.send('POST', '/referrals', { ...REF_BODY, patient_mrn: undefined, new_patient: PATIENT_BODY, reason: '' }); rec.is('Direct request without a reason', `${r.status} ${r.body.fields?.reason}`, '422 Reason for referral is required.');
  rec.is('Referrals and patients named Testwell', [(await a.send('GET', '/referrals')).body.total, (await a.send('GET', '/patients?search=testwell')).body.total], [32, 0]);
}, { timeout: 240_000 });
tc('INT-03', async (app, rec) => {
  const a = await app.as('intake'); const dates: [string, string][] = [['2026-12-15', 'future'], ['2025-02-29', 'real calendar date'], ['1906-12-13', '120 years'], ['2026-12-14', 'Age 0'], ['2024-02-29', 'Age 2'], ['1906-12-14', 'Age 120']];
  let n = 0;
  for (const [dob, want] of dates) {
    await start(a, 'new'); await fillPatient(a.page, { ...PATIENT, first: `Dob${'abcdef'[n++]}`, dob }); await fillReferral(a.page, REFERRAL); const hint = await a.page.locator('.field', { hasText: 'Date of birth' }).locator('.hint').innerText(); const saved = await trySave(a);
    if (want.startsWith('Age')) rec.is(dob, `${saved ? 'saved' : `refused: ${await a.fieldError('Date of birth')}`}, ${/Age \d+/.exec(hint)?.[0]}`, `saved, ${want}`); else { rec.has(dob, saved ? 'saved' : await a.fieldError('Date of birth'), want); if (want === 'future') await rec.shot(a.page, 'Date of birth in the future'); }
  }
});
tc('INT-04', async (app, rec) => {
  const a = await app.as('intake');
  for (const [first, last] of [['BRAM', 'thistlewood '], ['Bram  ', 'Thistlewood']]) { await start(a, 'new'); await fillPatient(a.page, { first, last, dob: '1971-07-29', phone: '202-555-0160' }); await fillReferral(a.page, REFERRAL); await a.button('Save referral').click(); await a.dialog().waitFor(); rec.has(`Warning for "${first}" "${last}"`, (await a.dialog().locator('.rows').innerText()).replace(/\s+/g, ' '), 'WF-10002'); rec.is('Link', await a.dialog().getByRole('link').getAttribute('href'), '/patients/WF-10002'); if (first === 'BRAM') await rec.shot(a.page, 'Duplicate patient warning'); await a.button('Back to the form').click(); }
  rec.is('Patients named Thistlewood', (await a.send('GET', '/patients?search=thistlewood')).body.total, 1);
});
tc('INT-05', async (app, rec) => {
  const reason = 'Référé par le médecin – says "please hurry" & asks for <quiet> room.\nSecond line.'; const a = await app.as('intake'); await start(a, 'calliope'); await fillReferral(a.page, { ...REFERRAL, priority: 'Urgent', reason }); const ref = await saveReferral(a);
  const read = async (p: Person) => ({ facts: (await p.page.locator('.facts').first().innerText()).replace(/\s+/g, ' '), reason: await p.page.locator('.prose p').innerText(), status: await p.status() }); const before = await read(a);
  rec.is('Reason as saved', before.reason, reason); await a.button('Log out').click(); const b = await app.as('intake', `/referrals/${ref}`); const after = await read(b); rec.note(`After the new login: ${after.facts}`); rec.is('All values identical', JSON.stringify(after) === JSON.stringify(before), true);
});
tc('INT-06', async (app, rec) => {
  const a = await app.as('intake'); await start(a, 'merri'); rec.has('Chosen patient', (await a.page.locator('.chosen').innerText()).replace(/\s+/g, ' '), 'Merriweather, Calliope'); await fillReferral(a.page, { ...REFERRAL, programme: 'Partial Day Programme' }); await saveReferral(a);
  rec.has('Patient of the referral', await a.page.locator('.eyebrow').innerText(), 'WF-10017'); rec.is('Number of patients', (await a.send('GET', '/patients')).body.total, 28);
  await a.open('/patients/WF-10017'); await a.link('New referral').click(); await a.page.locator('.chosen strong').waitFor(); rec.is('Patient when started from the record', await a.page.locator('.chosen strong').innerText(), 'Merriweather, Calliope');
});
tc('INT-07', async (app, rec) => {
  const a = await app.as('intake'); await start(a, 'calliope'); const p = a.page.getByLabel('Referring provider'); const list = async () => (await p.locator('option').allInnerTexts()).slice(1).sort();
  await fillReferral(a.page, { source: 'External provider' }); rec.is('External list', await list(), ['Old Quarry Hospital, Social Work', 'Provider Alpha (fictional)', 'Saltmarsh Community Clinic', 'Thistle Lane Counselling']);
  await p.selectOption('Provider Alpha (fictional)'); await fillReferral(a.page, { source: 'Internal department' }); rec.is('Provider after changing the source', await p.inputValue(), ''); rec.is('Internal list', await list(), ['Community Outreach Desk', 'Night Helpline', 'Outpatient Assessment Team']);
  const x = await a.send('POST', '/referrals', { ...REF_BODY, source_type: 'internal', provider_id: 1 }); const y = await a.send('POST', '/referrals', { ...REF_BODY, provider_id: 5 }); const z = await a.send('POST', '/referrals', { ...REF_BODY, source_type: 'clinician', provider_id: 9 }); rec.is('Direct requests: wrong type, inactive provider, unknown source type', [x.status, y.status, z.status], [422, 422, 422]);
});
tc('INT-08', async (app, rec) => {
  const a = await app.as('intake'); const programmes = ['Partial Day Programme', 'Intensive Outpatient'];
  for (const [d, want] of [['2026-12-15', 'cannot be in the future'], ['2025-12-13', 'more than 365 days ago'], ['2026-12-14', ''], ['2025-12-14', '']]) { await start(a, 'calliope'); await fillReferral(a.page, { ...REFERRAL, received: d, programme: want ? programmes[0] : programmes.shift()! }); const saved = await trySave(a); const got = saved ? 'accepted' : await a.fieldError('Received date'); if (want) rec.has(d, got, want); else rec.is(d, got, 'accepted'); }
});
tc('INT-09', async (app, rec) => {
  const a = await app.as('intake'); const programmes = ['Partial Day Programme', 'Intensive Outpatient'];
  for (const [label, reason, want] of [['9 characters', 'a'.repeat(9), 'at least 10'], ['1,001 characters', 'a'.repeat(1001), 'at most 1,000'], ['12 spaces', ' '.repeat(12), 'required'], ['10 characters', 'a'.repeat(10), ''], ['1,000 characters', 'a'.repeat(1000), '']]) { await start(a, 'calliope'); await fillReferral(a.page, { ...REFERRAL, reason, programme: want ? 'Partial Day Programme' : programmes.shift()! }); const saved = await trySave(a); const got = saved ? 'accepted' : await a.fieldError('Reason for referral'); if (want) rec.has(label, got, want); else rec.is(label, got, 'accepted'); }
});
tc('INT-10', async (app, rec) => {
  const a = await app.as('intake'); await start(a, 'larkspur'); await fillReferral(a.page, REFERRAL); await a.button('Save referral').click(); rec.has('Second referral, same programme', await alertText(a.page), 'REF-1027'); await rec.shot(a.page, 'Second open referral for the same programme is refused');
  await fillReferral(a.page, { programme: 'Intensive Outpatient' }); const other = await saveReferral(a); rec.note(`Other programme: saved as ${other}`); await a.open(`/referrals/${other}/edit`); await fillReferral(a.page, { programme: 'Residential Programme' }); await a.button('Save changes').click(); rec.has('Edit to the same programme', await alertText(a.page), 'REF-1027'); await act(a, 'REF-1027', 'Withdraw', 'Entered twice by mistake.'); await start(a, 'larkspur'); await fillReferral(a.page, REFERRAL); rec.note(`Same programme after withdrawal: saved as ${await saveReferral(a)}`); rec.is('Status', await a.status(), 'Pending approval');
  await start(a, 'fernsby'); await fillReferral(a.page, REFERRAL); const newer = await saveReferral(a); rec.note(`WF-10006: new referral saved as ${newer}`); await a.open('/referrals/REF-1032'); await a.button('Resubmit').click(); await confirm(a, 'Resubmit', 'Patient has agreed by now.'); rec.has('Resubmission of REF-1032', await alertText(a.dialog()), newer);
});
tc('INT-11', async (app, rec) => {
  const a = await app.as('intake', '/referrals/REF-1027/edit'); await fillReferral(a.page, { priority: 'Urgent' }); await a.button('Save changes').click(); await landed(a.page, /REF-1027$/); await a.page.getByText('Edited').first().waitFor(); rec.has('History of REF-1027', (await a.page.locator('.history li').first().innerText()).replace(/\s+/g, ' '), 'Priority');
  await a.open('/referrals/REF-1019'); rec.is('Edit details on the approved referral', await a.link('Edit details').count(), 0); await a.open('/referrals/REF-1019/edit'); rec.has('Edit address of the approved referral', await a.text(), 'locked'); await rec.shot(a.page, 'Locked referral details');
  const v = (await a.send('GET', '/referrals/REF-1019')).body; const r = await a.send('PUT', '/referrals/REF-1019', { ...REF_BODY, version: v.version }); rec.is('Direct edit', `${r.status} ${r.body.code}`, '409 locked'); rec.is('Programme unchanged', (await a.send('GET', '/referrals/REF-1019')).body.programme, v.programme);
});
tc('INT-12', async (app, rec) => {
  const a = await app.as('intake'); await start(a, 'new'); await fillPatient(a.page, { first: 'Rosalind', last: 'Cobblestone', dob: '1982-05-06', phone: '202-555-0119' }); await fillReferral(a.page, { ...REFERRAL, programme: 'Intensive Outpatient' }); await a.button('Save referral').click(); await a.dialog().waitFor(); rec.note('The duplicate warning appears'); await a.button('Use this patient').click(); await a.page.locator('.chosen strong').waitFor();
  rec.is('Chosen patient', await a.page.locator('.chosen strong').innerText(), 'Cobblestone, Rosalind'); rec.is('Referral fields', [await a.page.getByLabel('Programme').inputValue(), await a.page.getByLabel('Reason for referral').inputValue()], ['Intensive Outpatient', REFERRAL.reason]); await saveReferral(a); rec.has('Referral patient', await a.page.locator('.eyebrow').innerText(), 'WF-10019'); rec.is('Number of patients', (await a.send('GET', '/patients')).body.total, 28);
});
tc('INT-13', async (app, rec) => {
  const a = await app.as('intake', '/referrals/REF-1027'); const pick = async (open: string, name: string) => { await a.button(open).click(); const s = a.page.getByLabel('Clinician', { exact: true }); await s.locator('option', { hasText: 'Birchall' }).waitFor({ state: 'attached' }); const options = await s.locator('option').allInnerTexts(); await s.selectOption(name); await a.button('Save').click(); await a.page.getByText(`Clinician: `).first().waitFor(); await a.page.waitForTimeout(300); return options; };
  const options = await pick('Assign', 'Dr Anselm Birchall'); rec.has('After assignment', await facts(a, 'Assigned clinician'), 'Dr Anselm Birchall'); await pick('Change', 'Odile Crane, Nurse Practitioner'); rec.has('After the change', await facts(a, 'Assigned clinician'), 'Odile Crane'); rec.has('Latest history entry', (await a.page.locator('.history li').first().innerText()).replace(/\s+/g, ' '), 'Dr Anselm Birchall → Odile Crane'); rec.is('Dr Fenwick Moss offered', options.some((o) => o.includes('Moss')), false);
  await a.open('/referrals/REF-1005'); rec.is('Control on the admitted referral', await a.button(/^(Assign|Change)$/).count(), 0); const r = await a.send('POST', '/referrals/REF-1005/clinician', { clinician_id: 10 }); rec.is('Direct request', `${r.status} ${r.body.code}`, '409 locked');
});
tc('INT-14', async (app, rec) => {
  const a = await app.as('intake', '/referrals/REF-1027'); const box = a.page.getByRole('region', { name: 'Document register' }); const log = async (type: string, title: string, date: string) => { await box.getByLabel('Document type').selectOption(type); await box.getByLabel('Title').fill(title); await box.getByLabel('Received').fill(date); await box.getByRole('button', { name: 'Log document' }).click(); await a.page.waitForTimeout(450); return (await box.locator('.field .error').allInnerTexts()).join(' | '); };
  const before = await box.locator('.rows > li').count();
  await log('Referral letter', 'Letter from family doctor', '2026-12-14'); rec.has('Entry', (await box.locator('.rows > li').last().innerText()).replace(/\s+/g, ' '), 'Letter from family doctor Referral letter · received 14 Dec 2026 · logged by Imogen Fairweather'); rec.is('Without type and title', await log('', '', '2026-12-14'), 'Choose a document type. | Title is required.'); rec.is('Future date', await log('Referral letter', 'Letter two', '2026-12-15'), 'Received date cannot be in the future.'); rec.has('Text above the register', await box.locator('.hint').first().innerText(), 'Files are not uploaded'); rec.is('Entries added', (await box.locator('.rows > li').count()) - before, 1);
});
tc('INT-15', async (app, rec) => {
  const text = 'NOTE-MARKER-9001 Prefers a morning call.'; const c = await app.as('clinician', '/referrals/REF-1027'); const f = c.page.getByLabel('New clinical note'); await f.fill('Too short'); await c.button('Save note').click(); await c.page.waitForTimeout(300); rec.has('Note of 9 characters', await c.fieldError('New clinical note'), 'at least 10');
  await f.fill(text); await c.button('Save note').click(); await c.page.locator('.notes li', { hasText: 'NOTE-MARKER-9001' }).waitFor(); rec.has('Saved note', (await c.page.locator('.notes li').first().innerText()).replace(/\s+/g, ' '), 'Linnea Marsh'); await rec.shot(c.page, 'Clinical note as Clinician');
  const m = await app.as('manager', '/referrals/REF-1027'); rec.is('Admissions Manager: note shown, field to write', [(await m.text()).includes('NOTE-MARKER-9001'), await m.page.getByLabel('New clinical note').count()], [true, 0]);
  for (const who of ['intake', 'billing', 'viewer'] as const) { const a = await app.as(who, '/referrals/REF-1027'); rec.is(`${NAME[who]}: marker on page, in data`, [(await a.text()).includes('9001'), (await a.send('GET', '/referrals/REF-1027')).text.includes('9001')], [false, false]); }
});
tc('INT-16', async (app, rec) => {
  const a = await app.as('intake', '/referrals'); for (const term of ['REF-1014', 'quill', 'WF-10003']) { await a.page.getByRole('searchbox').fill(term); await a.button('Search').click(); await a.page.waitForTimeout(350); rec.is(`"${term}"`, await refs(a), ['REF-1014']); }
  await a.button('Clear filters').click(); await a.page.waitForTimeout(250); await a.page.getByLabel('Source').selectOption('internal'); await a.page.waitForTimeout(350); rec.is('Referring providers with source Internal department', [...new Set(await a.page.locator('tbody tr td:nth-child(6)').allInnerTexts())].sort(), ['Community Outreach Desk', 'Night Helpline', 'Outpatient Assessment Team']);
  await a.button('Clear filters').click(); await a.page.waitForTimeout(250); await a.page.getByLabel('Status').selectOption('pending'); await a.page.waitForTimeout(250); await a.page.getByLabel('Priority').selectOption('urgent'); await a.page.waitForTimeout(250); await a.button(/Received/).click(); await a.page.waitForTimeout(350); const before = await refs(a); rec.is('Pending and urgent, by date', before, ['REF-1025', 'REF-1031']);
  await a.page.reload(); await a.page.locator('tbody tr').first().waitFor(); rec.is('After reload', await refs(a), before); await a.link('REF-1025').click(); await a.page.locator('.status-line').waitFor(); await a.page.goBack(); await a.page.locator('tbody tr').first().waitFor(); await a.page.waitForTimeout(300); rec.is('After Back', await refs(a), before); rec.is('Filters after Back', [await a.page.getByLabel('Status').inputValue(), await a.page.getByLabel('Priority').inputValue()], ['pending', 'urgent']);
});
void confirm;
