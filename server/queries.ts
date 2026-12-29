import { all, get, type Row } from './db.ts';
import { local, nowIso, today } from './clock.ts';
import { faulty } from './faults.ts';
import { notAvailable, type User } from './http.ts';
import { ALWAYS_SEES_RESTRICTED, CONSENT_ROLES, POLICY_STATUS, PRIORITY, REFERRAL_STATUS, SOURCE, can, clean, formatPhone, hiddenFields, nameKey, phoneDigits, type Permission } from '../shared/domain.ts';

/** RULE-05: one SQL condition for restricted records, used by every query that returns or counts patient data. */
export function visible(user: User, patient = 'p', ignoreWithdrawal = false) {
  if (ALWAYS_SEES_RESTRICTED.includes(user.role)) return '1=1';
  if (!CONSENT_ROLES.includes(user.role)) return '1=0';
  const day = today();
  return `(${patient}.restricted = 0 OR EXISTS (SELECT 1 FROM consents c WHERE c.patient_id = ${patient}.id
    ${ignoreWithdrawal ? '' : 'AND c.withdrawn_at IS NULL'} AND c.granted_on <= '${day}' AND c.expires_on >= '${day}'
    AND (',' || c.scope || ',') LIKE '%,${user.role},%'))`;
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
export function sortRows(rows: Row[], key: string, dir: string, allowed: string[], fallback: string) {
  const k = allowed.includes(key) ? key : fallback;
  const sign = dir === 'desc' ? -1 : 1;
  return rows.sort((a, b) => sign * collator.compare(String(a[k] ?? ''), String(b[k] ?? '')) || a.id - b.id);
}
export const PAGE = 12;
export function paginate(rows: Row[], page: unknown) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const p = Math.min(pages, Math.max(1, Number(page) || 1));
  return { total: rows.length, page: p, pages, rows: rows.slice((p - 1) * PAGE, p * PAGE) };
}

// Patients
export function listPatients(user: User, q: Record<string, string>) {
  const rows = all(`SELECT p.id, p.mrn, p.first_name, p.last_name, p.dob, p.phone, p.email, p.restricted, p.updated_at,
      (SELECT COUNT(*) FROM referrals r WHERE r.patient_id = p.id AND r.status IN ('pending','approved','scheduled','admitted')) AS open_referrals
    FROM patients p WHERE ${visible(user)}`);
  const term = nameKey(q.search);
  const digits = phoneDigits(q.search).replace(/\D/g, '');
  const found = rows.filter((p) => {
    const text = [p.first_name, p.last_name, `${p.first_name} ${p.last_name}`, `${p.last_name}, ${p.first_name}`, p.mrn].map(nameKey);
    return (!term || text.some((t) => t.includes(term)) || (digits.length >= 3 && p.phone.includes(digits)))
      && (q.open !== 'yes' || p.open_referrals > 0) && (q.open !== 'no' || p.open_referrals === 0)
      && (q.restricted !== 'yes' || p.restricted === 1) && (q.restricted !== 'no' || p.restricted === 0);
  }).map((p) => ({ ...p, name: `${p.last_name}, ${p.first_name}`, phone: formatPhone(p.phone) }));
  return sortRows(found, q.sort, q.dir, ['name', 'mrn', 'dob', 'updated_at'], 'name');
}
export function findPatient(user: User, mrn: string): Row {
  const p = get(`SELECT p.*, u.name AS updated_by_name FROM patients p JOIN users u ON u.id = p.updated_by WHERE p.mrn = ? AND ${visible(user)}`, mrn);
  if (!p) throw notAvailable();
  return p;
}

// Referrals
const REFERRAL_SQL = `SELECT r.*, p.mrn, p.first_name, p.last_name, p.restricted, pr.name AS provider, cl.name AS clinician, f.name AS facility, f.zone,
    cu.name AS created_by_name, du.name AS decided_by_name, uu.name AS updated_by_name
  FROM referrals r JOIN patients p ON p.id = r.patient_id JOIN providers pr ON pr.id = r.provider_id LEFT JOIN providers cl ON cl.id = r.clinician_id
  JOIN facilities f ON f.id = r.facility_id JOIN users cu ON cu.id = r.created_by JOIN users uu ON uu.id = r.updated_by LEFT JOIN users du ON du.id = r.decided_by`;

const shapeReferral = (user: User, r: Row): Row => {
  const row: Row = { ...r, patient: `${r.last_name}, ${r.first_name}`, status_label: REFERRAL_STATUS[r.status as keyof typeof REFERRAL_STATUS], source: SOURCE[r.source_type as keyof typeof SOURCE], priority_label: PRIORITY[r.priority as keyof typeof PRIORITY] };
  if (hiddenFields(user.role).includes('reason')) { delete row.reason; delete row.status_reason; }
  return row;
};
export function listReferrals(user: User, q: Record<string, string>, ignoreWithdrawal = false) {
  const term = nameKey(q.search);
  const withoutNote = q.note === 'none' && can(user.role, 'note.view') ? 'AND NOT EXISTS (SELECT 1 FROM notes n WHERE n.referral_id = r.id)' : '';
  const rows = all(`${REFERRAL_SQL} WHERE ${visible(user, 'p', ignoreWithdrawal)} ${withoutNote}`).map((r) => shapeReferral(user, r)).filter((r) =>
    (!term || [r.ref, r.mrn, r.patient, `${r.first_name} ${r.last_name}`].map(nameKey).some((t) => t.includes(term)))
    && (!q.status || q.status.split(',').includes(r.status)) && (!q.source || r.source_type === q.source)
    && (!q.priority || r.priority === q.priority) && (!q.facility || String(r.facility_id) === q.facility)
    && (!q.from || r.received_date >= q.from) && (!q.to || (faulty('CF-07') ? r.received_date < q.to : r.received_date <= q.to)));
  return sortRows(rows, q.sort, q.dir, ['ref', 'patient', 'received_date', 'status_label', 'programme', 'priority', 'facility'], 'ref');
}
export function findReferral(user: User, ref: string): Row {
  const r = get(`${REFERRAL_SQL} WHERE r.ref = ? AND ${visible(user)}`, ref);
  if (!r) throw notAvailable();
  return shapeReferral(user, r);
}
export function referralExport(user: User, rows: Row[]) {
  const columns = [
    { key: 'ref', label: 'referral' }, { key: 'patient', label: 'patient' }, { key: 'mrn', label: 'patient_number' }, { key: 'source', label: 'source' },
    { key: 'provider', label: 'referring_provider' }, { key: 'programme', label: 'programme' }, { key: 'facility', label: 'facility' }, { key: 'priority_label', label: 'priority' },
    { key: 'received_date', label: 'received_date' }, { key: 'status_label', label: 'status' }, { key: 'clinician', label: 'assigned_clinician' },
  ];
  if (can(user.role, 'referral.reason')) columns.push({ key: 'reason', label: 'reason_for_referral' });
  const withNotes = can(user.role, 'note.view') || (faulty('CF-01') && user.role === 'billing');
  if (withNotes) columns.push({ key: 'clinical_notes', label: 'clinical_notes' });
  return { columns, rows: withNotes ? rows.map((r) => ({ ...r, clinical_notes: all('SELECT body FROM notes WHERE referral_id = ? ORDER BY id', r.id).map((n) => n.body).join('\n') })) : rows };
}

// Appointments. All local dates and times are produced here, so the browser never converts them.
export function shapeAppointment(a: Row): Row {
  const start = local(a.start_utc, a.zone);
  const end = local(a.end_utc, a.zone);
  const [from, to] = [start.toFormat('ZZZZ'), end.toFormat('ZZZZ')];
  // When clocks change during the appointment, both ends show their own abbreviation.
  const time_label = from === to ? `${start.toFormat('HH:mm')}–${end.toFormat('HH:mm')} ${from}` : `${start.toFormat('HH:mm')} ${from}–${end.toFormat('HH:mm')} ${to}`;
  return { ...a, upcoming: a.start_utc > nowIso(), time_label, zone_range: from === to ? from : `${from}/${to}`, patient: `${a.last_name}, ${a.first_name}`, date: start.toISODate(), start: start.toFormat('HH:mm'), end: end.toFormat('HH:mm'), end_date: end.toISODate(), zone_label: start.toFormat('ZZZZ'), day_label: start.setLocale('en-US').toFormat('ccc d LLL yyyy'), state_label: a.state === 'booked' ? 'Booked' : 'Cancelled' };
}
export const APPOINTMENT_SQL = `SELECT a.*, r.ref, r.status AS referral_status, p.id AS patient_id, p.mrn, p.first_name, p.last_name, p.restricted, ro.name AS room, f.id AS facility_id, f.name AS facility, f.zone
  FROM appointments a JOIN referrals r ON r.id = a.referral_id JOIN patients p ON p.id = r.patient_id JOIN rooms ro ON ro.id = a.room_id JOIN facilities f ON f.id = ro.facility_id`;
export function listAppointments(user: User, q: Record<string, string>) {
  return all(`${APPOINTMENT_SQL} WHERE ${visible(user)} ORDER BY a.start_utc, a.id`).map(shapeAppointment).map((a) => (hiddenFields(user.role).includes('reason') ? { ...a, cancel_reason: undefined } : a)).filter((a: Row) =>
    (!q.from || a.date >= q.from) && (!q.to || a.date <= q.to) && (!q.facility || String(a.facility_id) === q.facility) && (!q.state || a.state === q.state)
    && (!q.referral || a.ref === q.referral));
}

// Insurance
const POLICY_SQL = `SELECT i.*, p.mrn, p.first_name, p.last_name, p.restricted, u.name AS status_by_name FROM policies i JOIN patients p ON p.id = i.patient_id LEFT JOIN users u ON u.id = i.status_by`;
const shapePolicy = (i: Row): Row => ({ ...i, patient: `${i.last_name}, ${i.first_name}`, status_label: POLICY_STATUS[i.status as keyof typeof POLICY_STATUS] });
export function listPolicies(user: User, q: Record<string, string>) {
  const term = nameKey(q.search);
  const rows = all(`${POLICY_SQL} WHERE ${visible(user)}`).map(shapePolicy).filter((i) =>
    (!q.status || i.status === q.status) && (!q.payer || i.payer === q.payer) && (!q.patient || i.mrn === q.patient)
    && (!term || [i.mrn, i.patient, `${i.first_name} ${i.last_name}`, i.member_id].map(nameKey).some((t) => t.includes(term))));
  return sortRows(rows, q.sort, q.dir, ['patient', 'payer', 'member_id', 'status_label', 'start_date'], 'patient');
}
export function findPolicy(user: User, id: number): Row {
  const i = get(`${POLICY_SQL} WHERE i.id = ? AND ${visible(user)}`, id);
  if (!i) throw notAvailable();
  return shapePolicy(i);
}

// Consent
export function consentState(c: Row) {
  if (c.withdrawn_at) return 'Withdrawn';
  if (c.expires_on < today()) return 'Expired';
  return 'Active';
}
export const listConsents = (patientId: number): Row[] =>
  all('SELECT c.*, u.name AS created_by_name FROM consents c JOIN users u ON u.id = c.created_by WHERE c.patient_id = ? ORDER BY c.id DESC', patientId)
    .map((c) => ({ ...c, state: consentState(c), roles: c.scope.split(',') }));

// History
const ENTITY_ACCESS: Record<string, Permission> = { 'Clinical note': 'note.view', Appointment: 'schedule.view', Policy: 'insurance.view', Consent: 'consent.view', Document: 'document.view' };
export function history(user: User, where: { patientId?: number; referralId?: number }) {
  const rows = where.referralId ? all('SELECT * FROM audit WHERE referral_id = ? ORDER BY id DESC', where.referralId) : all('SELECT * FROM audit WHERE patient_id = ? ORDER BY id DESC', where.patientId!);
  const hidden = hiddenFields(user.role);
  const names = new Map(all('SELECT id, name FROM users').map((u) => [u.id, u.name]));
  return rows.filter((h) => !ENTITY_ACCESS[h.entity] || can(user.role, ENTITY_ACCESS[h.entity])).map((h) => ({
    id: h.id, at: h.at, user: names.get(h.user_id) ?? h.username, action: h.action, entity: h.entity, ref: h.ref,
    changes: JSON.parse(h.changes).filter((c: Row) => !hidden.includes(c.field)), reason: hidden.includes('reason') ? '' : h.reason,
  }));
}
export const searchText = clean;
