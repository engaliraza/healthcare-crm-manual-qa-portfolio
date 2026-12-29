import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { all, get, run, tx, type Row } from './db.ts';
import { local, now, nowIso, toUtc, today } from './clock.ts';
import { FAULTS, faulty, isFaultyBuild } from './faults.ts';
import { ApiError, assertValid, audit, authenticate, csv, diff, forbidden, invalid, login, logout, need, notAvailable, refuse, sendCsv, type Change, type User } from './http.ts';
import * as q from './queries.ts';
import { resetDemo } from './seed.ts';
import * as d from '../shared/domain.ts';

export const VERSION: string = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8')).version;
const query = (req: Request) => req.query as Record<string, string>;
const nextRef = (table: string, column: string, prefix: string, start: number) =>
  `${prefix}${Math.max(start, ...all(`SELECT ${column} AS v FROM ${table}`).map((r) => Number(r.v.slice(prefix.length)))) + 1}`;

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'");
    if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '200kb' }));
  const api = express.Router();

  api.get('/meta', (_req, res) => {
    res.json({ version: VERSION, faulty: isFaultyBuild(), faults: isFaultyBuild() ? FAULTS : undefined, now: nowIso(), today: today(), zone: d.ORG_ZONE });
  });
  api.post('/login', (req, res) => { res.json({ user: login(String(req.body.username ?? ''), String(req.body.password ?? ''), res) }); });
  api.post('/logout', (req, res) => { logout(req, res); res.json({ ok: true }); });

  api.use(authenticate);
  api.use((req, _res, next) => {
    // Changes must come from the application's own scripts, not from a form on another site.
    if (req.method !== 'GET' && req.headers['x-wrenfield'] !== '1') throw new ApiError(400, 'bad_request', 'The request was not sent by the application.');
    next();
  });
  api.get('/me', (req, res) => { res.json({ user: req.user }); });
  api.get('/lookups', need('patient.view'), (_req, res) => {
    res.json({ facilities: all('SELECT * FROM facilities ORDER BY id'), rooms: all('SELECT * FROM rooms ORDER BY id'), providers: all('SELECT * FROM providers WHERE active = 1 ORDER BY name') });
  });

  // ---------------------------------------------------------------- Dashboard
  api.get('/dashboard', (req, res) => {
    const u = req.user;
    if (u.role === 'admin') {
      const day = today();
      const todays = all('SELECT at FROM audit').filter((a) => local(a.at, d.ORG_ZONE).toISODate() === day).length;
      return void res.json({ figures: [
        { label: 'Active users', value: get('SELECT COUNT(*) n FROM users WHERE active = 1')!.n, link: '/users?state=active' },
        { label: 'Inactive users', value: get('SELECT COUNT(*) n FROM users WHERE active = 0')!.n, link: '/users?state=inactive' },
        { label: 'Audit entries today', value: todays, link: `/audit?from=${day}&to=${day}` },
      ], tasks: [] });
    }
    const referrals = q.listReferrals(u, {});
    const count = (s: d.ReferralStatus) => referrals.filter((r) => r.status === s).length;
    const statuses = (Object.keys(d.REFERRAL_STATUS) as d.ReferralStatus[]).map((s) => ({ status: s, label: d.REFERRAL_STATUS[s], count: count(s) }));
    const pendingFigure = count('pending') + (faulty('CF-06') ? count('rejected') : 0);
    const status = (label: string, s: d.ReferralStatus, value = count(s)) => ({ label, value, link: `/referrals?status=${s}` });
    let figures: { label: string; value: number; link: string }[] = [status('Pending approval', 'pending', pendingFigure), status('Approved, not booked', 'approved'), status('Scheduled', 'scheduled'), status('Admitted', 'admitted')];
    if (u.role === 'billing') {
      const policies = q.listPolicies(u, {});
      figures = (Object.keys(d.POLICY_STATUS) as d.PolicyStatus[]).map((s) => ({ label: `Policies: ${d.POLICY_STATUS[s].toLowerCase()}`, value: policies.filter((i) => i.status === s).length, link: `/insurance?status=${s}` }));
    }
    const task = (label: string, value: number, link: string) => ({ label, count: value, link });
    const tasks = {
      intake: () => [task('Correct or withdraw rejected referrals', count('rejected'), '/referrals?status=rejected'), task('Book an appointment for approved referrals', count('approved'), '/referrals?status=approved')],
      manager: () => [task('Decide referrals waiting for approval', referrals.filter((r) => r.status === 'pending' && !isOwn(u, r)).length, '/approvals?own=hide')],
      clinician: () => [task('Write a clinical note for pending referrals without one', q.listReferrals(u, { status: 'pending', note: 'none' }).length, '/referrals?status=pending&note=none')],
      billing: () => [task('Verify pending policies', figures[0].value, '/insurance?status=pending'), task('Re-check expired policies', figures[3].value, '/insurance?status=expired')],
      viewer: () => [], admin: () => [],
    }[u.role]().filter((t) => t.count > 0);
    const day = today();
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const end = d.shiftDate(day, { days: -7 * (7 - i) });
      const start = d.shiftDate(end, { days: -6 });
      return { start, end, count: referrals.filter((r) => r.received_date >= start && r.received_date <= end).length };
    });
    res.json({
      figures, tasks, statuses, referralTotal: referrals.length, weeks,
      pending: d.can(u.role, 'referral.decide') ? referrals.filter((r) => r.status === 'pending').sort((a, b) => a.received_date.localeCompare(b.received_date)).slice(0, 5) : undefined,
      upcoming: d.can(u.role, 'schedule.view') ? q.listAppointments(u, { state: 'booked' }).filter((a) => a.start_utc >= nowIso() && a.start_utc < new Date(now().getTime() + 7 * 864e5).toISOString()) : undefined,
    });
  });

  // ---------------------------------------------------------------- Patients
  const PATIENT_FIELDS = ['first_name', 'last_name', 'dob', 'phone', 'email', 'address', 'emergency_contact'];
  const patientValues = (b: Row): Row => ({ first_name: d.clean(b.first_name), last_name: d.clean(b.last_name), dob: d.cleanText(b.dob), phone: d.phoneDigits(b.phone), email: d.cleanText(b.email), address: d.clean(b.address), emergency_contact: d.clean(b.emergency_contact) });
  const checkPatient = (b: Row, prefix = '') => {
    const errors = d.validatePatient(b, today());
    if (faulty('CF-05') && errors.phone?.includes('required')) delete errors.phone;
    return Object.fromEntries(Object.entries(errors).map(([k, m]) => [prefix + k, m]));
  };
  /** RULE-07. Stops with a warning unless the user confirmed a separate record and gave a reason. */
  const checkDuplicate = (b: Row, except = '') => {
    const matches = all('SELECT mrn, first_name, last_name, dob FROM patients WHERE dob = ? AND mrn <> ?', d.cleanText(b.dob), except)
      .filter((p) => d.nameKey(p.first_name) === d.nameKey(b.first_name) && d.nameKey(p.last_name) === d.nameKey(b.last_name));
    if (!matches.length) return '';
    if (!b.confirm_duplicate) throw refuse('A patient with the same name and date of birth already exists.', 'duplicate_patient', { matches });
    const problem = d.checkLength(b.duplicate_reason, 'Reason', 10, 300);
    if (problem) throw invalid({ duplicate_reason: problem });
    return `Separate record confirmed: ${d.cleanText(b.duplicate_reason)}`;
  };
  const insertPatient = (u: User, b: Row): Row => {
    const reason = checkDuplicate(b);
    const v = patientValues(b);
    const mrn = nextRef('patients', 'mrn', 'WF-', 10000);
    run('INSERT INTO patients (mrn, first_name, last_name, dob, phone, email, address, emergency_contact, created_at, created_by, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      mrn, v.first_name, v.last_name, v.dob, v.phone, v.email, v.address, v.emergency_contact, nowIso(), u.id, nowIso(), u.id);
    const p = get('SELECT * FROM patients WHERE mrn = ?', mrn)!;
    audit(u, 'Created', 'Patient', mrn, { patientId: p.id, reason });
    return p;
  };

  api.get('/patients', need('patient.view'), (req, res) => { res.json(q.paginate(q.listPatients(req.user, query(req)), req.query.page)); });
  api.post('/patients', need('patient.edit'), (req, res) => {
    assertValid(checkPatient(req.body));
    res.status(201).json(tx(() => insertPatient(req.user, req.body)));
  });
  api.get('/patients/:mrn', need('patient.view'), (req, res) => {
    const u = req.user;
    const p = q.findPatient(u, String(req.params.mrn));
    res.json({
      ...p, phone: d.formatPhone(p.phone), age: d.ageOn(p.dob, today()),
      referrals: q.listReferrals(u, { search: p.mrn, sort: 'received_date', dir: 'desc' }),
      policies: d.can(u.role, 'insurance.view') ? q.listPolicies(u, { patient: p.mrn }) : undefined,
      consents: d.can(u.role, 'consent.view') ? q.listConsents(p.id) : undefined,
      appointments: d.can(u.role, 'schedule.view') ? q.listAppointments(u, {}).filter((a) => a.patient_id === p.id) : undefined,
      history: q.history(u, { patientId: p.id }),
    });
  });
  api.put('/patients/:mrn', need('patient.edit'), (req, res) => {
    const u = req.user;
    assertValid(checkPatient(req.body));
    res.json(tx(() => {
      const before = q.findPatient(u, String(req.params.mrn));
      if (Number(req.body.version) !== before.version) throw refuse(`${before.updated_by_name} changed this record while you were editing. Your changes were not saved.`, 'stale');
      const v = patientValues(req.body);
      const changes = diff(before, v, PATIENT_FIELDS);
      const identity = changes.some((c) => ['first_name', 'last_name', 'dob'].includes(c.field));
      const reason = identity ? checkDuplicate(req.body, before.mrn) : '';
      if (changes.length) {
        run('UPDATE patients SET first_name=?, last_name=?, dob=?, phone=?, email=?, address=?, emergency_contact=?, version=version+1, updated_at=?, updated_by=? WHERE id=?',
          v.first_name, v.last_name, v.dob, v.phone, v.email, v.address, v.emergency_contact, nowIso(), u.id, before.id);
        audit(u, 'Edited', 'Patient', before.mrn, { patientId: before.id, changes, reason });
      }
      return { mrn: before.mrn };
    }));
  });
  api.post('/patients/:mrn/restriction', need('patient.restrict'), (req, res) => {
    const u = req.user;
    const p = q.findPatient(u, String(req.params.mrn));
    const problem = d.checkLength(req.body.reason, 'Reason', 10, 300);
    if (problem) throw invalid({ reason: problem });
    const restricted = req.body.restricted ? 1 : 0;
    if (restricted === p.restricted) throw refuse('The record already has this setting.');
    tx(() => {
      run('UPDATE patients SET restricted=?, version=version+1, updated_at=?, updated_by=? WHERE id=?', restricted, nowIso(), u.id, p.id);
      audit(u, restricted ? 'Restricted' : 'Restriction removed', 'Patient', p.mrn, { patientId: p.id, reason: d.cleanText(req.body.reason) });
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------- Consent
  api.post('/patients/:mrn/consents', need('consent.edit'), (req, res) => {
    const u = req.user;
    const p = q.findPatient(u, String(req.params.mrn));
    const b = req.body;
    const roles = (Array.isArray(b.roles) ? b.roles : []).filter((r: d.Role) => d.CONSENT_ROLES.includes(r));
    const e: d.FieldErrors = {};
    if (!roles.length) e.roles = 'Choose at least one role.';
    if (!d.isRealDate(b.granted_on ?? '')) e.granted_on = 'Enter the date the consent was given.';
    else if (b.granted_on > today()) e.granted_on = 'The granted date cannot be in the future.';
    if (!d.isRealDate(b.expires_on ?? '')) e.expires_on = 'Enter an expiry date.';
    else if (!e.granted_on && b.expires_on < b.granted_on) e.expires_on = 'The expiry date cannot be before the granted date.';
    if (!d.CONSENT_METHODS.includes(b.method)) e.method = 'Choose how the consent was obtained.';
    const active = q.listConsents(p.id).find((c) => c.state === 'Active' && c.roles.some((r: d.Role) => roles.includes(r)));
    if (active && !e.roles) e.roles = `There is already an active consent for ${active.roles.filter((r: d.Role) => roles.includes(r)).map((r: d.Role) => d.ROLE_LABEL[r]).join(' and ')} until ${active.expires_on}. Withdraw it first.`;
    assertValid(e);
    tx(() => {
      run('INSERT INTO consents (patient_id, scope, granted_on, expires_on, method, created_by, created_at) VALUES (?,?,?,?,?,?,?)', p.id, roles.join(','), b.granted_on, b.expires_on, b.method, u.id, nowIso());
      audit(u, 'Consent recorded', 'Consent', p.mrn, { patientId: p.id, reason: `${roles.map((r: d.Role) => d.ROLE_LABEL[r]).join(', ')}; ${b.granted_on} to ${b.expires_on}` });
    });
    res.status(201).json({ ok: true });
  });
  api.post('/consents/:id/withdraw', need('consent.edit'), (req, res) => {
    const c = get('SELECT c.*, p.mrn FROM consents c JOIN patients p ON p.id = c.patient_id WHERE c.id = ?', Number(req.params.id));
    if (!c) throw notAvailable();
    if (q.consentState(c) !== 'Active') throw refuse('Only an active consent can be withdrawn.');
    const problem = d.checkLength(req.body.reason, 'Reason', 5, 300);
    if (problem) throw invalid({ reason: problem });
    tx(() => {
      run('UPDATE consents SET withdrawn_at = ?, withdrawn_reason = ? WHERE id = ?', nowIso(), d.cleanText(req.body.reason), c.id);
      audit(req.user, 'Consent withdrawn', 'Consent', c.mrn, { patientId: c.patient_id, reason: d.cleanText(req.body.reason) });
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------- Referrals
  const checkProvider = (b: Row): d.FieldErrors => {
    const e: d.FieldErrors = {};
    const p = get('SELECT * FROM providers WHERE id = ? AND active = 1', Number(b.provider_id) || 0);
    if (b.source_type && !(b.source_type in d.SOURCE)) e.source_type = 'Choose a source type.';
    if (b.provider_id && (!p || p.kind !== b.source_type)) e.provider_id = 'Choose an active provider that matches the source type.';
    if (b.clinician_id && !get(`SELECT id FROM providers WHERE id = ? AND active = 1 AND kind = 'clinician'`, Number(b.clinician_id))) e.clinician_id = 'Choose an active clinician.';
    if (b.programme && !d.PROGRAMMES.includes(b.programme)) e.programme = 'Choose a programme.';
    if (b.facility_id && !get('SELECT id FROM facilities WHERE id = ?', Number(b.facility_id))) e.facility_id = 'Choose a facility.';
    return e;
  };
  const checkOpenReferral = (patientId: number, programme: string, except = 0) => {
    const open = get(`SELECT ref FROM referrals WHERE patient_id = ? AND programme = ? AND id <> ? AND status IN ('pending','approved','scheduled','admitted')`, patientId, programme, except);
    if (open) throw refuse(`This patient already has an open referral for ${programme} (${open.ref}).`, 'open_referral');
  };
  const REFERRAL_FIELDS = ['source_type', 'provider', 'programme', 'facility', 'priority', 'funding', 'received_date', 'reason', 'clinician'];
  const nameFields = (v: Row): Row => ({ ...v, provider: get('SELECT name FROM providers WHERE id = ?', Number(v.provider_id))?.name, clinician: v.clinician_id ? get('SELECT name FROM providers WHERE id = ?', Number(v.clinician_id))?.name : '', facility: get('SELECT name FROM facilities WHERE id = ?', Number(v.facility_id))?.name });

  api.get('/referrals', need('referral.view'), (req, res) => { res.json(q.paginate(q.listReferrals(req.user, query(req)), req.query.page)); });
  api.get('/referrals/export.csv', need('referral.view'), (req, res) => {
    const rows = q.listReferrals(req.user, query(req));
    const out = q.referralExport(req.user, rows);
    audit(req.user, 'Exported', 'Referral list', `${rows.length} rows`);
    sendCsv(res, 'referrals.csv', csv(out.columns, out.rows));
  });
  api.get('/bookable-referrals', need('schedule.edit'), (req, res) => {
    res.json({ rows: q.listReferrals(req.user, { status: 'approved,scheduled', sort: 'patient' }).map((r) => ({ ref: r.ref, patient: r.patient, programme: r.programme })) });
  });
  api.get('/approvals', need('referral.decide'), (req, res) => {
    const rows = q.listReferrals(req.user, { status: 'pending' }).map((r): Row => ({ ...r, own: isOwn(req.user, r) })).filter((r) => req.query.own !== 'hide' || !r.own);
    res.json({ rows: rows.sort((a, b) => a.received_date.localeCompare(b.received_date) || a.id - b.id) });
  });
  api.post('/referrals', need('referral.edit'), (req, res) => {
    const u = req.user;
    const b = req.body;
    const e = { ...d.validateReferral(b, today()), ...checkProvider(b) };
    if (b.new_patient) Object.assign(e, checkPatient(b.new_patient, 'patient.'));
    else if (!b.patient_mrn) e.patient_mrn = 'Choose a patient or register a new one.';
    assertValid(e);
    const ref = tx(() => {
      const p = b.new_patient ? insertPatient(u, b.new_patient) : q.findPatient(u, b.patient_mrn);
      checkOpenReferral(p.id, b.programme);
      const code = nextRef('referrals', 'ref', 'REF-', 1000);
      run(`INSERT INTO referrals (ref, patient_id, source_type, provider_id, clinician_id, programme, facility_id, priority, funding, received_date, reason, status, created_at, created_by, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,'pending',?,?,?,?)`,
        code, p.id, b.source_type, Number(b.provider_id), Number(b.clinician_id) || null, b.programme, Number(b.facility_id), b.priority === 'urgent' ? 'urgent' : 'routine', b.funding === 'self_pay' ? 'self_pay' : 'insurance', b.received_date, d.cleanText(b.reason), nowIso(), u.id, nowIso(), u.id);
      const id = get('SELECT id FROM referrals WHERE ref = ?', code)!.id;
      audit(u, 'Created', 'Referral', code, { patientId: p.id, referralId: id, changes: [{ field: 'status', before: '', after: 'Pending approval' }] });
      return code;
    });
    res.status(201).json({ ref });
  });
  const insuranceState = (patientId: number): Row => {
    const rows = all('SELECT status, start_date, end_date FROM policies WHERE patient_id = ?', patientId);
    const day = today();
    const verified = rows.some((i) => i.status === 'verified' && i.start_date <= day && (!i.end_date || i.end_date >= day));
    const best = ['verified', 'pending', 'expired', 'not_eligible'].find((s) => rows.some((i) => i.status === s));
    const label = verified ? 'Verified' : best === 'verified' ? 'Verified, not valid today' : best ? d.POLICY_STATUS[best as d.PolicyStatus] : 'No policy on record';
    return { verified, status: best ?? null, label };
  };
  /** RULE-02: created, edited or resubmitted by this user. */
  const isOwn = (u: User, r: Row) => r.created_by === u.id || Boolean(get(`SELECT id FROM audit WHERE referral_id = ? AND user_id = ? AND entity = 'Referral' AND action IN ('Edited', 'Resubmitted')`, r.id, u.id));
  /** Changes whenever something changes that this user can see and that matters for a decision: details, notes, bookings (FR-ADM-10). */
  const actionKey = (u: User, r: Row) => [r.version, d.can(u.role, 'note.view') ? get('SELECT COUNT(*) n FROM notes WHERE referral_id = ?', r.id)!.n : 0, get('SELECT COALESCE(SUM(version), 0) n FROM appointments WHERE referral_id = ?', r.id)!.n].join('.');
  const allowedActions = (u: User, r: Row) => {
    const actions = (Object.keys(d.TRANSITIONS) as d.Action[]).filter((a) => {
      const t = d.TRANSITIONS[a];
      const from: string[] = faulty('CF-09') && a === 'approve' ? [...t.from, 'rejected'] : t.from;
      return from.includes(r.status) && d.can(u.role, t.permission);
    });
    const own = r.status === 'pending' && d.can(u.role, 'referral.decide') && isOwn(u, r);
    return { actions: own ? actions.filter((a) => a !== 'approve' && a !== 'reject') : actions, own };
  };
  api.get('/referrals/:ref', need('referral.view'), (req, res) => {
    const u = req.user;
    const r = q.findReferral(u, String(req.params.ref));
    res.json({
      ...r, ...allowedActions(u, r), action_key: actionKey(u, r), insurance: d.can(u.role, 'insurance.view') ? insuranceState(r.patient_id) : undefined,
      documents: d.can(u.role, 'document.view') ? all('SELECT x.*, u.name AS created_by_name FROM documents x JOIN users u ON u.id = x.created_by WHERE referral_id = ? ORDER BY x.id', r.id) : undefined,
      notes: d.can(u.role, 'note.view') ? all('SELECT x.*, u.name AS created_by_name FROM notes x JOIN users u ON u.id = x.created_by WHERE referral_id = ? ORDER BY x.id DESC', r.id) : undefined,
      appointments: d.can(u.role, 'schedule.view') ? q.listAppointments(u, { referral: r.ref }) : undefined,
      history: q.history(u, { referralId: r.id }),
    });
  });
  const assertFresh = (r: Row, version: unknown) => {
    if (Number(version) !== r.version) throw refuse(`${r.updated_by_name} changed this record while you were working. Your changes were not saved.`, 'stale');
  };
  api.put('/referrals/:ref', need('referral.edit'), (req, res) => {
    const u = req.user;
    const b = req.body;
    assertValid({ ...d.validateReferral(b, today()), ...checkProvider(b) });
    tx(() => {
      const r = q.findReferral(u, String(req.params.ref));
      if (!['pending', 'rejected'].includes(r.status)) throw refuse(`Referral details are locked because the status is "${r.status_label}".`, 'locked');
      assertFresh(r, b.version);
      if (r.status === 'pending') checkOpenReferral(r.patient_id, b.programme, r.id);
      const v = nameFields({ ...b, reason: d.cleanText(b.reason) });
      const changes = diff(r, v, REFERRAL_FIELDS);
      if (!changes.length) return;
      run('UPDATE referrals SET source_type=?, provider_id=?, clinician_id=?, programme=?, facility_id=?, priority=?, funding=?, received_date=?, reason=?, version=version+1, updated_at=?, updated_by=? WHERE id=?',
        b.source_type, Number(b.provider_id), Number(b.clinician_id) || null, b.programme, Number(b.facility_id), b.priority === 'urgent' ? 'urgent' : 'routine', b.funding === 'self_pay' ? 'self_pay' : 'insurance', b.received_date, v.reason, nowIso(), u.id, r.id);
      audit(u, 'Edited', 'Referral', r.ref, { patientId: r.patient_id, referralId: r.id, changes });
    });
    res.json({ ok: true });
  });
  api.post('/referrals/:ref/clinician', need('referral.edit'), (req, res) => {
    const u = req.user;
    tx(() => {
      const r = q.findReferral(u, String(req.params.ref));
      if (!['pending', 'rejected', 'approved', 'scheduled'].includes(r.status)) throw refuse(`The clinician cannot change because the status is "${r.status_label}".`, 'locked');
      const c = get(`SELECT * FROM providers WHERE id = ? AND kind = 'clinician' AND active = 1`, Number(req.body.clinician_id) || 0);
      if (!c) throw invalid({ clinician_id: 'Choose an active clinician.' });
      if (c.id === r.clinician_id) return;
      run('UPDATE referrals SET clinician_id=?, version=version+1, updated_at=?, updated_by=? WHERE id=?', c.id, nowIso(), u.id, r.id);
      audit(u, 'Clinician assigned', 'Referral', r.ref, { patientId: r.patient_id, referralId: r.id, changes: [{ field: 'clinician', before: r.clinician ?? '', after: c.name }] });
    });
    res.json({ ok: true });
  });
  api.post('/referrals/:ref/funding', need('referral.admit'), (req, res) => {
    const u = req.user;
    tx(() => {
      const r = q.findReferral(u, String(req.params.ref));
      if (!['approved', 'scheduled'].includes(r.status)) throw refuse(`The funding cannot change here because the status is "${r.status_label}".`, 'locked');
      const to = r.funding === 'self_pay' ? 'insurance' : 'self_pay';
      const problem = d.checkLength(req.body.reason, 'Reason', 10, 300);
      if (problem) throw invalid({ reason: problem });
      run('UPDATE referrals SET funding = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE id = ?', to, nowIso(), u.id, r.id);
      audit(u, 'Funding changed', 'Referral', r.ref, { patientId: r.patient_id, referralId: r.id, reason: d.cleanText(req.body.reason), changes: [{ field: 'funding', before: d.FUNDING[r.funding as 'insurance'], after: d.FUNDING[to] }] });
    });
    res.json({ ok: true });
  });
  const setStatus = (u: User, r: Row, to: d.ReferralStatus, action: string, reason = '', decided = false) => {
    run(`UPDATE referrals SET status=?, status_reason=?, version=version+1, updated_at=?, updated_by=?${decided ? ', decided_by=?, decided_at=?' : ''} WHERE id=?`, to, reason, nowIso(), u.id, ...(decided ? [u.id, nowIso()] : []), r.id);
    audit(u, action, 'Referral', r.ref, { patientId: r.patient_id, referralId: r.id, reason, changes: [{ field: 'status', before: d.REFERRAL_STATUS[r.status as d.ReferralStatus], after: d.REFERRAL_STATUS[to] }] });
  };
  api.post('/referrals/:ref/actions/:action', (req, res) => {
    const u = req.user;
    const action = String(req.params.action) as d.Action;
    const t = d.TRANSITIONS[action];
    if (!t) throw notAvailable();
    if (!d.can(u.role, t.permission)) throw forbidden();
    tx(() => {
      const r = q.findReferral(u, String(req.params.ref));
      const { actions, own } = allowedActions(u, r);
      if (own && ['approve', 'reject'].includes(action)) throw refuse('You created or edited this referral, so another Admissions Manager must decide it.', 'own_referral');
      if (!actions.includes(action)) {
        const by = r.decided_by_name && ['approve', 'reject'].includes(action) ? ` ${r.decided_by_name} already decided it.` : '';
        throw refuse(`This action is not possible while the status is "${r.status_label}".${by}`, 'wrong_status');
      }
      if (String(req.body.version) !== actionKey(u, r)) {
        const what = String(req.body.version).split('.')[0] === String(r.version) ? 'A note or a booking was added or changed' : `${r.updated_by_name} changed this referral`;
        throw refuse(`${what} after you opened it. Close this dialog, read the current details and then decide.`, 'stale');
      }
      const reason = d.cleanText(req.body.reason);
      if (['reject', 'resubmit', 'withdraw'].includes(action)) {
        const problem = d.checkLength(reason, action === 'resubmit' ? 'Note' : 'Reason', 10, 500);
        if (problem) throw invalid({ reason: problem });
      }
      if (action === 'resubmit') checkOpenReferral(r.patient_id, r.programme, r.id);
      if (action === 'discharge' && !d.DISCHARGE_OUTCOMES.includes(req.body.reason)) throw invalid({ reason: 'Choose a discharge outcome.' });
      if (action === 'admit') {
        const first = q.listAppointments(u, { referral: r.ref, state: 'booked' })[0];
        if (first.date > today(first.zone)) throw refuse(`The appointment is on ${first.day_label}. Admission is possible from that date.`, 'too_early');
        if (r.funding !== 'self_pay' && !insuranceState(r.patient_id).verified) throw refuse('No verified insurance policy that is valid today. Ask Billing to verify a policy, or change the funding to self-pay.', 'no_cover');
      }
      if (action === 'withdraw') {
        for (const a of all(`SELECT * FROM appointments WHERE referral_id = ? AND state = 'booked'`, r.id)) {
          run(`UPDATE appointments SET state = 'cancelled', cancel_reason = 'Referral withdrawn', version = version + 1 WHERE id = ?`, a.id);
          audit(u, 'Cancelled', 'Appointment', r.ref, { patientId: r.patient_id, referralId: r.id, reason: 'Referral withdrawn' });
        }
      }
      // A new round starts with a resubmission. The earlier decision stays in the history only.
      if (action === 'resubmit') run('UPDATE referrals SET decided_by = NULL, decided_at = NULL WHERE id = ?', r.id);
      setStatus(u, r, t.to, { approve: 'Approved', reject: 'Rejected', resubmit: 'Resubmitted', withdraw: 'Withdrawn', admit: 'Admitted', discharge: 'Discharged' }[action], reason, action === 'approve' || action === 'reject');
    });
    res.json({ ok: true });
  });
  api.post('/referrals/:ref/documents', need('document.add'), (req, res) => {
    const u = req.user;
    const b = req.body;
    const r = q.findReferral(u, String(req.params.ref));
    const e: d.FieldErrors = {};
    if (!d.DOCUMENT_TYPES.includes(b.type)) e.type = 'Choose a document type.';
    const title = d.checkLength(b.title, 'Title', 3, 120);
    if (title) e.title = title;
    if (!d.isRealDate(b.received_date ?? '')) e.received_date = 'Received date is required.';
    else if (b.received_date > today()) e.received_date = 'Received date cannot be in the future.';
    assertValid(e);
    tx(() => {
      run('INSERT INTO documents (referral_id, type, title, received_date, created_by, created_at) VALUES (?,?,?,?,?,?)', r.id, b.type, d.clean(b.title), b.received_date, u.id, nowIso());
      audit(u, 'Document logged', 'Document', r.ref, { patientId: r.patient_id, referralId: r.id, reason: `${b.type}: ${d.clean(b.title)}` });
    });
    res.status(201).json({ ok: true });
  });
  api.post('/referrals/:ref/notes', need('note.add'), (req, res) => {
    const u = req.user;
    const r = q.findReferral(u, String(req.params.ref));
    const problem = d.checkLength(req.body.body, 'Clinical note', 10, 4000);
    if (problem) throw invalid({ body: problem });
    tx(() => {
      run('INSERT INTO notes (referral_id, body, created_by, created_at) VALUES (?,?,?,?)', r.id, d.cleanText(req.body.body), u.id, nowIso());
      audit(u, 'Clinical note added', 'Clinical note', r.ref, { patientId: r.patient_id, referralId: r.id });
    });
    res.status(201).json({ ok: true });
  });

  // ---------------------------------------------------------------- Schedule
  const slot = (b: Row, except = 0, patientId: number) => {
    const room = get('SELECT ro.*, f.zone, f.name AS facility FROM rooms ro JOIN facilities f ON f.id = ro.facility_id WHERE ro.id = ?', Number(b.room_id) || 0);
    const e: d.FieldErrors = {};
    if (!room) e.room_id = 'Choose a room.';
    if (!d.isRealDate(b.date ?? '')) e.date = 'Choose a date.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time ?? '')) e.time = 'Choose a start time.';
    else if (Number(b.time.slice(3)) % 15) e.time = 'Start times are on the quarter hour, for example 10:15.';
    if (!d.DURATIONS.includes(Number(b.duration) as 30)) e.duration = 'Choose a duration.';
    assertValid(e);
    const start = toUtc(b.date, b.time, room!.zone);
    if (!start) throw invalid({ time: `${b.time} does not exist on this date in ${room!.facility}, because clocks go forward.` });
    if (start.toJSDate() <= now()) throw invalid({ time: 'The start must be in the future.' });
    if (b.date > d.shiftDate(today(room!.zone), { days: d.BOOKING_WINDOW_DAYS })) throw invalid({ date: `Appointments can be booked up to ${d.BOOKING_WINDOW_DAYS} days ahead.` });
    const from = start.toUTC().toISO()!;
    const to = start.plus({ minutes: Number(b.duration) }).toUTC().toISO()!;
    const clash = all(`${q.APPOINTMENT_SQL} WHERE a.state = 'booked' AND a.id <> ? AND a.start_utc < ? AND a.end_utc > ?`, except, to, from).map(q.shapeAppointment);
    const roomClash = clash.find((a) => a.room_id === room!.id && (!faulty('CF-03') || a.start_utc === from));
    if (roomClash) throw refuse(`${room!.name} is already booked from ${roomClash.start} to ${roomClash.end} ${roomClash.zone_label} on ${roomClash.day_label} (${roomClash.ref}).`, 'room_conflict');
    const patientClash = clash.find((a) => a.patient_id === patientId);
    if (patientClash) throw refuse(`This patient already has an appointment from ${patientClash.start} to ${patientClash.end} ${patientClash.zone_label} on ${patientClash.day_label} (${patientClash.ref}).`, 'patient_conflict');
    return { room: room!, from, to };
  };
  const describe = (utc: string, room: Row) => `${local(utc, room.zone).toFormat('yyyy-MM-dd HH:mm ZZZZ')}, ${room.name}, ${room.facility}`;

  api.get('/appointments', need('schedule.view'), (req, res) => { res.json({ rows: q.listAppointments(req.user, query(req)) }); });
  api.post('/appointments', need('schedule.edit'), (req, res) => {
    const u = req.user;
    tx(() => {
      const r = q.findReferral(u, String(req.body.referral ?? ''));
      if (!['approved', 'scheduled'].includes(r.status)) throw refuse(`Approval is required before booking. The status of ${r.ref} is "${r.status_label}".`, 'not_approved');
      const s = slot(req.body, 0, r.patient_id);
      run('INSERT INTO appointments (referral_id, room_id, start_utc, end_utc, duration, created_by, created_at) VALUES (?,?,?,?,?,?,?)', r.id, s.room.id, s.from, s.to, Number(req.body.duration), u.id, nowIso());
      audit(u, 'Booked', 'Appointment', r.ref, { patientId: r.patient_id, referralId: r.id, changes: [{ field: 'appointment', before: '', after: describe(s.from, s.room) }] });
      if (r.status === 'approved') setStatus(u, r, 'scheduled', 'Scheduled');
    });
    res.status(201).json({ ok: true });
  });
  const findBooked = (u: User, id: number, version: unknown, cancel = false) => {
    const a = q.listAppointments(u, {}).find((x) => x.id === id);
    if (!a) throw notAvailable();
    if (a.state !== 'booked') throw refuse('This appointment is already cancelled.');
    if (a.referral_status !== 'scheduled' && !(cancel && a.upcoming)) throw refuse('This appointment can no longer change, because the patient was admitted.');
    if (Number(version) !== a.version) throw refuse('This appointment was changed by someone else. Reload to see the current time.', 'stale');
    return a;
  };
  api.post('/appointments/:id/reschedule', need('schedule.edit'), (req, res) => {
    const u = req.user;
    tx(() => {
      const a = findBooked(u, Number(req.params.id), req.body.version);
      const s = slot(req.body, a.id, a.patient_id);
      const before = describe(a.start_utc, { name: a.room, zone: a.zone, facility: a.facility });
      run('UPDATE appointments SET room_id=?, start_utc=?, end_utc=?, duration=?, version=version+1 WHERE id=?', s.room.id, s.from, s.to, Number(req.body.duration), a.id);
      audit(u, 'Rescheduled', 'Appointment', a.ref, { patientId: a.patient_id, referralId: a.referral_id, changes: [{ field: 'appointment', before, after: describe(s.from, s.room) }] });
    });
    res.json({ ok: true });
  });
  api.post('/appointments/:id/cancel', need('schedule.edit'), (req, res) => {
    const u = req.user;
    const problem = d.checkLength(req.body.reason, 'Reason', 5, 300);
    if (problem) throw invalid({ reason: problem });
    tx(() => {
      const a = findBooked(u, Number(req.params.id), req.body.version, true);
      run(`UPDATE appointments SET state='cancelled', cancel_reason=?, version=version+1 WHERE id=?`, d.cleanText(req.body.reason), a.id);
      audit(u, 'Cancelled', 'Appointment', a.ref, { patientId: a.patient_id, referralId: a.referral_id, reason: d.cleanText(req.body.reason), changes: [{ field: 'appointment', before: describe(a.start_utc, { name: a.room, zone: a.zone, facility: a.facility }), after: 'Cancelled' }] });
      if (a.referral_status === 'scheduled' && !get(`SELECT id FROM appointments WHERE referral_id = ? AND state = 'booked'`, a.referral_id)) setStatus(u, q.findReferral(u, a.ref), 'approved', 'Returned to scheduling');
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------- Insurance
  const memberId = (v: unknown) => (faulty('CF-02') ? String(v ?? '').toUpperCase() : d.memberKey(v));
  const checkPolicyDuplicate = (patientId: number, b: Row, except = 0) => {
    const same = get('SELECT * FROM policies WHERE patient_id = ? AND payer = ? AND member_id = ? AND id <> ?', patientId, b.payer, memberId(b.member_id), except);
    if (same) throw refuse(`This patient already has a ${same.payer} policy with member identifier ${same.member_id} (status: ${d.POLICY_STATUS[same.status as d.PolicyStatus]}).`, 'duplicate_policy');
  };
  api.get('/insurance', need('insurance.view'), (req, res) => { res.json(q.paginate(q.listPolicies(req.user, query(req)), req.query.page)); });
  api.post('/patients/:mrn/policies', need('insurance.edit'), (req, res) => {
    const u = req.user;
    const b = req.body;
    assertValid(d.validatePolicy(b));
    tx(() => {
      const p = q.findPatient(u, String(req.params.mrn));
      checkPolicyDuplicate(p.id, b);
      run('INSERT INTO policies (patient_id, payer, member_id, holder, group_no, start_date, end_date, created_at, created_by) VALUES (?,?,?,?,?,?,?,?,?)', p.id, b.payer, memberId(b.member_id), d.clean(b.holder), d.clean(b.group_no), b.start_date, d.cleanText(b.end_date), nowIso(), u.id);
      audit(u, 'Policy added', 'Policy', p.mrn, { patientId: p.id, changes: [{ field: 'member_id', before: '', after: memberId(b.member_id) }, { field: 'verification', before: '', after: 'Pending' }] });
    });
    res.status(201).json({ ok: true });
  });
  api.put('/policies/:id', need('insurance.edit'), (req, res) => {
    const u = req.user;
    const b = req.body;
    assertValid(d.validatePolicy(b));
    tx(() => {
      const i = q.findPolicy(u, Number(req.params.id));
      if (Number(b.version) !== i.version) throw refuse('This policy was changed by someone else. Reload to see the current details.', 'stale');
      checkPolicyDuplicate(i.patient_id, b, i.id);
      const v: Row = { payer: b.payer, member_id: memberId(b.member_id), holder: d.clean(b.holder), group_no: d.clean(b.group_no), start_date: b.start_date, end_date: d.cleanText(b.end_date) };
      const changes = diff(i, v, Object.keys(v));
      if (!changes.length) return;
      const back = i.status === 'verified' && changes.some((c) => c.field === 'payer' || c.field === 'member_id');
      if (back) changes.push({ field: 'verification', before: 'Verified', after: 'Pending' });
      run(`UPDATE policies SET payer=?, member_id=?, holder=?, group_no=?, start_date=?, end_date=?, version=version+1${back ? ", status='pending', status_by=NULL, status_at=NULL" : ''} WHERE id=?`, v.payer, v.member_id, v.holder, v.group_no, v.start_date, v.end_date, i.id);
      audit(u, 'Policy edited', 'Policy', i.mrn, { patientId: i.patient_id, changes });
    });
    res.json({ ok: true });
  });
  api.post('/policies/:id/status', need('insurance.verify'), (req, res) => {
    const u = req.user;
    tx(() => {
      const i = q.findPolicy(u, Number(req.params.id));
      const to = req.body.status as d.PolicyStatus;
      if (Number(req.body.version) !== i.version) throw refuse('This policy was changed by someone else. Reload to see the current status.', 'stale');
      if (!d.POLICY_TRANSITIONS[i.status as d.PolicyStatus].includes(to)) throw refuse(`A policy cannot change from "${i.status_label}" to "${d.POLICY_STATUS[to] ?? to}".`, 'wrong_status');
      if (to === 'verified' && i.end_date && i.end_date < today()) throw refuse(`This policy ended on ${i.end_date} and cannot be verified.`, 'policy_ended');
      run('UPDATE policies SET status=?, status_at=?, status_by=?, version=version+1 WHERE id=?', to, nowIso(), u.id, i.id);
      audit(u, 'Verification changed', 'Policy', i.mrn, { patientId: i.patient_id, changes: [{ field: 'verification', before: i.status_label, after: d.POLICY_STATUS[to] }] });
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------- Reports
  const REPORT_PERMISSION = { referrals: 'report.referrals', appointments: 'report.appointments', insurance: 'report.insurance' } as const;
  type ReportType = keyof typeof REPORT_PERMISSION;
  const buildReport = (u: User, type: ReportType, f: Record<string, string>, saved = false) => {
    if (!REPORT_PERMISSION[type]) throw notAvailable();
    if (!d.can(u.role, REPORT_PERMISSION[type])) throw forbidden();
    for (const k of ['from', 'to']) if (f[k] && !d.isRealDate(f[k])) throw invalid({ [k]: 'Enter a real calendar date.' });
    if (f.from && f.to && f.from > f.to) throw invalid({ to: 'The end date cannot be before the start date.' });
    const group = (rows: Row[], labels: string[], key: string) => labels.map((label) => ({ label, count: rows.filter((r) => r[key] === label).length }));
    if (type === 'referrals') {
      const rows = q.sortRows(q.listReferrals(u, { from: f.from, to: f.to, status: f.status, facility: f.facility }, saved && faulty('CF-10')), 'received_date', 'asc', ['received_date'], 'received_date');
      return { title: 'Referral status report', counts: group(rows, Object.values(d.REFERRAL_STATUS), 'status_label'), ...q.referralExport(u, rows) };
    }
    if (type === 'appointments') {
      let rows = q.listAppointments(u, { from: f.from, to: f.to, facility: f.facility, state: f.state });
      if (faulty('CF-04')) rows = rows.map((a) => ({ ...a, date: a.start_utc.slice(0, 10) }));
      return { title: 'Appointment report', counts: group(rows, ['Booked', 'Cancelled'], 'state_label'), rows, columns: [
        { key: 'date', label: 'date' }, { key: 'start', label: 'start' }, { key: 'end', label: 'end' }, { key: 'zone_range', label: 'time_zone' }, { key: 'facility', label: 'facility' }, { key: 'room', label: 'room' },
        { key: 'ref', label: 'referral' }, { key: 'patient', label: 'patient' }, { key: 'mrn', label: 'patient_number' }, { key: 'state_label', label: 'state' }] };
    }
    const rows = q.listPolicies(u, { status: f.status, payer: f.payer });
    return { title: 'Insurance verification report', counts: group(rows, Object.values(d.POLICY_STATUS), 'status_label'), rows, columns: [
      { key: 'patient', label: 'patient' }, { key: 'mrn', label: 'patient_number' }, { key: 'payer', label: 'payer' }, { key: 'member_id', label: 'member_identifier' }, { key: 'holder', label: 'policy_holder' },
      { key: 'start_date', label: 'start_date' }, { key: 'end_date', label: 'end_date' }, { key: 'status_label', label: 'verification_status' }] };
  };
  const ownSaved = (u: User, id: unknown) => {
    const s = get('SELECT * FROM saved_reports WHERE id = ? AND user_id = ?', Number(id) || 0, u.id);
    if (!s) throw notAvailable();
    return s;
  };
  const reportFor = (req: Request) => {
    const type = String(req.params.type) as ReportType;
    if (req.query.saved) ownSaved(req.user, req.query.saved);
    return buildReport(req.user, type, query(req), Boolean(req.query.saved));
  };
  api.get('/reports/:type', (req, res) => {
    const r = reportFor(req);
    // Rows are cut down to the permitted columns, so nothing hidden reaches the browser.
    res.json({ title: r.title, total: r.rows.length, counts: r.counts, columns: r.columns, rows: r.rows.map((row: Row) => Object.fromEntries(r.columns.map((c) => [c.key, row[c.key] ?? '']))), generated: nowIso(), by: `${req.user.name}, ${d.ROLE_LABEL[req.user.role]}` });
  });
  api.get('/reports/:type/export.csv', (req, res) => {
    const r = reportFor(req);
    audit(req.user, 'Exported', r.title, `${r.rows.length} rows`);
    sendCsv(res, `${String(req.params.type)}-report.csv`, csv(r.columns, r.rows));
  });
  api.get('/saved-reports', (req, res) => { res.json({ rows: all('SELECT id, name, type, filters FROM saved_reports WHERE user_id = ? ORDER BY name', req.user.id).map((s) => ({ ...s, filters: JSON.parse(s.filters) })) }); });
  api.post('/saved-reports', (req, res) => {
    const type = req.body.type as ReportType;
    if (!REPORT_PERMISSION[type] || !d.can(req.user.role, REPORT_PERMISSION[type])) throw forbidden();
    const name = d.clean(req.body.name);
    const problem = d.checkLength(name, 'Name', 3, 60);
    if (problem) throw invalid({ name: problem });
    if (get('SELECT id FROM saved_reports WHERE user_id = ? AND lower(name) = lower(?)', req.user.id, name)) throw invalid({ name: 'You already have a saved report with this name.' });
    const filters = Object.fromEntries(['from', 'to', 'status', 'facility', 'state', 'payer'].filter((k) => req.body.filters?.[k]).map((k) => [k, String(req.body.filters[k])]));
    const id = Number(run('INSERT INTO saved_reports (user_id, name, type, filters, created_at) VALUES (?,?,?,?,?)', req.user.id, name, type, JSON.stringify(filters), nowIso()).lastInsertRowid);
    res.status(201).json({ id });
  });
  api.delete('/saved-reports/:id', (req, res) => { run('DELETE FROM saved_reports WHERE id = ?', ownSaved(req.user, req.params.id).id); res.json({ ok: true }); });

  // ---------------------------------------------------------------- Administration
  api.get('/users', need('user.manage'), (req, res) => {
    const rows = all('SELECT id, username, name, role, active FROM users ORDER BY name').filter((u) => !req.query.state || u.active === (req.query.state === 'active' ? 1 : 0));
    res.json({ rows });
  });
  api.patch('/users/:id', need('user.manage'), (req, res) => {
    const target = get('SELECT * FROM users WHERE id = ?', Number(req.params.id));
    if (!target) throw notAvailable();
    if (target.id === req.user.id) throw refuse('You cannot change your own role or deactivate your own account.');
    const { role, active } = req.body;
    const changes: Change[] = [];
    if (role !== undefined && role !== target.role) {
      if (!d.ROLES.includes(role)) throw invalid({ role: 'Choose a role.' });
      changes.push({ field: 'role', before: d.ROLE_LABEL[target.role as d.Role], after: d.ROLE_LABEL[role as d.Role] });
    }
    if (active !== undefined && Number(active) !== target.active) changes.push({ field: 'account', before: target.active ? 'Active' : 'Inactive', after: active ? 'Active' : 'Inactive' });
    if (changes.length) tx(() => {
      run('UPDATE users SET role = ?, active = ? WHERE id = ?', role ?? target.role, active === undefined ? target.active : active ? 1 : 0, target.id);
      audit(req.user, 'Account changed', 'User', target.username, { changes });
    });
    res.json({ ok: true });
  });
  api.get('/audit', need('audit.view'), (req, res) => {
    const f = query(req);
    const rows = all('SELECT id, at, username, action, entity, ref, changes FROM audit ORDER BY id DESC').map((a) => ({ ...a, day: local(a.at, d.ORG_ZONE).toISODate()!, changes: JSON.parse(a.changes) } as Row))
      .filter((a) => (!f.user || a.username === f.user) && (!f.action || a.action === f.action) && (!f.from || a.day >= f.from) && (!f.to || a.day <= f.to))
      // Values are shown for accounts only. For patient records the log names the changed fields.
      .map((a) => ({ ...a, changes: a.entity === 'User' ? a.changes : a.changes.map((c: Row) => ({ field: c.field })) }));
    res.json({ ...q.paginate(rows, f.page), users: all('SELECT DISTINCT username FROM audit ORDER BY username').map((u) => u.username), actions: all('SELECT DISTINCT action FROM audit ORDER BY action').map((a) => a.action) });
  });
  api.post('/admin/reset', need('demo.reset'), (_req, res) => { resetDemo(); res.json({ ok: true }); });

  api.use(() => { throw notAvailable(); });
  api.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ApiError) return void res.status(error.status).json({ code: error.code, message: error.message, ...error.extra });
    if ((error as { type?: string })?.type === 'entity.parse.failed') return void res.status(400).json({ code: 'bad_request', message: 'The request could not be read.' });
    console.error(error);
    res.status(500).json({ code: 'server_error', message: 'Something went wrong on the server. Nothing was saved. Try again.' });
  });
  app.use('/api', api);

  const dist = resolve(import.meta.dirname, '../dist');
  if (existsSync(dist)) {
    app.use(express.static(dist, { index: false }));
    app.get(/.*/, (_req, res) => { res.sendFile('index.html', { root: dist }); });
  }
  return app;
}
