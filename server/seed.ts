// Deterministic starting data. Every person, provider, payer and identifier is invented.
// Phone numbers use the reserved 555-01xx range and email addresses use example.com.
import { db, run, TABLES, tx, get } from './db.ts';
import { DEFAULT_ANCHOR, toUtc } from './clock.ts';
import { hashPassword } from './http.ts';
import { ROLE_LABEL, type Role } from '../shared/domain.ts';

export const DEMO_PASSWORD = 'Wrenfield-Demo-1';
let cachedHash = '';

const USERS = [
  ['imogen.fairweather', 'Imogen Fairweather', 'intake', 1], ['caspian.reedley', 'Caspian Reedley', 'intake', 1],
  ['marguerite.ashdown', 'Marguerite Ashdown', 'manager', 1], ['tobias.wexcombe', 'Tobias Wexcombe', 'manager', 1],
  ['linnea.marsh', 'Linnea Marsh', 'clinician', 1], ['osric.penhallow', 'Osric Penhallow', 'billing', 1],
  ['petra.vale', 'Petra Vale', 'viewer', 1], ['rowan.tilbury', 'Rowan Tilbury', 'admin', 1], ['dorian.kettle', 'Dorian Kettle', 'intake', 0],
] as const;
const PROVIDERS = [
  ['Provider Alpha (fictional)', 'external', 1], ['Saltmarsh Community Clinic', 'external', 1], ['Thistle Lane Counselling', 'external', 1], ['Old Quarry Hospital, Social Work', 'external', 1], ['Gable End Practice', 'external', 0],
  ['Outpatient Assessment Team', 'internal', 1], ['Community Outreach Desk', 'internal', 1], ['Night Helpline', 'internal', 1],
  ['Dr Linnea Marsh', 'clinician', 1], ['Dr Anselm Birchall', 'clinician', 1], ['Odile Crane, Nurse Practitioner', 'clinician', 1], ['Dr Fenwick Moss', 'clinician', 0],
] as const;
const PATIENTS = `Odette Larkspur 1984-03-11|Bram Thistlewood 1971-07-29|Ines Quillfeather 1992-11-02|Jasper Underhill-Rowe 1966-01-20|Maeve O'Thornby 2001-05-17|Lucian Fernsby 1958-09-08|Élodie Marchwick 1989-12-30|Cormac Hazelgrove 1995-02-28|Tabitha Winterbourne 1979-06-14|Rufus Applegarth 1963-10-03|Saoirse Greenmantle 1998-08-21|Ambrose Stillwater 1948-04-05|Philippa Duskwell 1986-07-07|Leopold Brackenridge 1974-11-19|Wilhelmina Frost-Vale 1990-01-31|Desmond Oakhollow 1955-03-25|Calliope Merriweather 2003-09-12|Ignatius Pell 1969-12-01|Rosalind Cobblestone 1982-05-06|Thaddeus Nightjar 1977-08-18|Beatrix Hollowell 1993-10-27|Evander Silverbrook 1960-02-09|Marigold Tansley 1987-04-16|Percival Stonecroft 1952-06-30|Juniper Ashenford 2000-02-29|Alaric Wynterset 1981-09-23|Seraphina Millbrook 1996-12-14|Quentin Harrowgate 1973-05-28`
  .split('|').map((s) => { const p = s.split(' '); return [p[0], p.slice(1, -1).join(' '), p.at(-1)!]; });

const PR = ['Residential Programme', 'Partial Day Programme', 'Intensive Outpatient', 'Outpatient Assessment'];
type Extra = { by?: number; decider?: number; reason?: string; first?: string; note?: string; appt?: [number, string, string, number]; self?: 1; urgent?: 1; clin?: number };
// patient, provider, programme, facility, received date, status, reason for referral, extra
const REFERRALS: [number, number, number, number, string, string, string, Extra][] = [
  [28, 2, 0, 1, '2026-10-20', 'discharged', 'Structured residential support after two unsuccessful outpatient attempts.', { appt: [1, '2026-10-26', '10:00', 60], note: 'Assessment completed. Suitable for the residential programme.', clin: 9 }],
  [22, 1, 1, 1, '2026-10-22', 'discharged', 'Step-down support requested by the family doctor.', { appt: [2, '2026-10-29', '13:00', 60], note: 'Goals agreed for a four-week stay.', clin: 10 }],
  [12, 4, 0, 1, '2026-10-27', 'withdrawn', 'Hospital discharge planning, patient later chose a service nearer home.', { reason: 'Patient chose a service closer to home.' }],
  [18, 6, 3, 2, '2026-10-29', 'discharged', 'Initial assessment requested by the outpatient team.', { appt: [5, '2026-11-04', '09:30', 90], clin: 11, note: 'Assessment only. No further treatment indicated at this time.' }],
  [10, 1, 0, 1, '2026-11-03', 'admitted', 'Residential stay recommended after repeated crisis contacts.', { appt: [1, '2026-11-09', '10:00', 60], clin: 9, note: 'Sleep and appetite improving since arrival.' }],
  [16, 3, 2, 1, '2026-11-05', 'admitted', 'Counsellor recommends a more intensive weekly programme.', { appt: [3, '2026-11-12', '15:00', 60], clin: 10, note: 'Attending all sessions so far.' }],
  [4, 2, 0, 2, '2026-11-09', 'admitted', 'Family request for residential care with a quiet setting.', { appt: [4, '2026-11-16', '11:00', 60], clin: 11, note: 'Settled well. Review planned in week three.' }],
  [21, 7, 1, 1, '2026-11-11', 'admitted', 'Outreach team reports growing isolation at home.', { appt: [2, '2026-11-18', '09:00', 60], clin: 9, self: 1, note: 'Prefers morning group sessions.' }],
  [6, 4, 3, 2, '2026-11-12', 'withdrawn', 'Assessment requested before a planned hospital stay.', { reason: 'Hospital stay was brought forward.' }],
  [24, 3, 0, 1, '2026-11-17', 'admitted', 'Residential care recommended after a long wait elsewhere.', { appt: [1, '2026-11-24', '14:00', 60], clin: 10, note: 'Record restricted at the patient\'s request.' }],
  [2, 1, 2, 1, '2026-11-19', 'rejected', 'Evening programme requested because of shift work.', { reason: 'The evening group is full until February. Please offer the day programme.' }],
  [13, 2, 0, 1, '2026-11-23', 'scheduled', 'Residential stay requested after assessment in the community.', { appt: [1, '2026-12-14', '14:00', 60], clin: 9, note: 'Ready for admission. Prefers a ground-floor room.' }],
  [15, 6, 1, 1, '2026-11-24', 'scheduled', 'Day programme recommended after outpatient assessment.', { appt: [2, '2026-12-14', '15:30', 60], clin: 10 }],
  [3, 1, 0, 1, '2026-11-25', 'scheduled', 'Residential stay requested, travels from another state.', { appt: [1, '2026-12-16', '23:30', 60], clin: 9, note: 'NOTE-MARKER-7731 Reports difficulty sleeping. Arrival late in the evening is agreed.' }],
  [8, 3, 3, 2, '2026-11-27', 'scheduled', 'Counsellor asks for a full assessment.', { appt: [5, '2026-12-15', '10:00', 90], clin: 11 }],
  [26, 2, 2, 1, '2026-11-30', 'scheduled', 'Three evenings a week suggested by the clinic.', { appt: [3, '2026-12-17', '10:00', 60], clin: 10, self: 1 }],
  [20, 4, 0, 1, '2026-12-01', 'scheduled', 'Transfer from hospital, social work team involved.', { appt: [2, '2026-12-18', '11:00', 120], clin: 9, urgent: 1, note: 'Restricted record. Transfer papers reviewed.' }],
  [23, 7, 1, 2, '2026-12-01', 'scheduled', 'Outreach team suggests a structured day programme.', { appt: [4, '2026-12-22', '09:00', 60], clin: 11 }],
  [17, 1, 3, 1, '2026-12-02', 'approved', 'First assessment requested by the family doctor.', { clin: 10 }],
  [7, 2, 0, 1, '2026-12-03', 'approved', 'Residential stay after a period of outpatient care.', { clin: 9, note: 'Outpatient notes reviewed. Residential stay supported.' }],
  [11, 3, 2, 1, '2026-12-03', 'approved', 'Weekly sessions are no longer enough, says the counsellor.', { clin: 10 }],
  [19, 6, 1, 2, '2026-12-04', 'approved', 'Day programme agreed during outpatient assessment.', { self: 1, clin: 11 }],
  [14, 4, 0, 1, '2026-12-04', 'approved', 'Hospital requests a residential place, high-profile patient.', { urgent: 1, clin: 9, note: 'Restricted record. Discuss only with the care team.' }],
  [25, 1, 3, 2, '2026-12-05', 'rejected', 'Assessment requested, contact details incomplete.', { reason: 'The referral letter is missing. Please ask the provider for it.' }],
  [5, 8, 2, 1, '2026-12-07', 'pending', 'Called the night helpline twice and asked for regular support.', { urgent: 1, note: 'Spoke with the patient by phone. Motivated to start.' }],
  [9, 3, 0, 1, '2026-12-08', 'pending', 'Counsellor recommends a residential stay.', { by: 2 }],
  [1, 1, 0, 1, '2026-12-09', 'pending', 'Residential stay recommended by the family doctor.', { note: 'Medication list received and reviewed.' }],
  [27, 2, 1, 2, '2026-12-10', 'pending', 'Clinic suggests a structured day programme near home.', { by: 2 }],
  [22, 6, 3, 1, '2026-12-11', 'pending', 'Follow-up assessment after earlier day programme.', { by: 3 }],
  [18, 7, 2, 2, '2026-12-11', 'pending', 'Outreach team asks for regular group sessions.', {}],
  [12, 4, 1, 1, '2026-12-13', 'pending', 'Hospital discharge planned for this week.', { urgent: 1, by: 2 }],
  [6, 1, 0, 2, '2026-12-13', 'rejected', 'Residential stay requested by a relative.', { by: 2, reason: 'The patient has not agreed to the referral yet. Please confirm with the patient.' }],
];
// patient, payer, member identifier, group, start, end, status
const POLICIES: [number, string, string, string, string, string, string][] = [
  [1, 'Pinwheel Health Plan', 'PWH4410023', 'G-100', '2026-01-01', '', 'pending'], [2, 'Copperleaf Mutual', 'CLM778201', '', '2025-07-01', '', 'verified'],
  [3, 'Lanternway Benefits', 'LWB5520917', 'LW-22', '2026-01-01', '2027-06-30', 'verified'], [4, 'Pinwheel Health Plan', 'PWH4410088', 'G-100', '2026-03-01', '', 'verified'],
  [5, 'Juniper Oak Assurance', 'JOA90311', '', '2026-05-01', '', 'pending'], [6, 'Copperleaf Mutual', 'CLM660142', '', '2024-01-01', '2025-12-31', 'expired'],
  [7, 'Pinwheel Health Plan', 'PWH4410191', 'G-104', '2026-02-01', '', 'verified'], [8, 'Lanternway Benefits', 'LWB5521300', '', '2026-01-01', '', 'pending'],
  [9, 'Copperleaf Mutual', 'CLM778455', '', '2026-01-01', '', 'pending'], [10, 'Juniper Oak Assurance', 'JOA90455', '', '2025-01-01', '', 'verified'],
  [11, 'Pinwheel Health Plan', 'PWH4410277', 'G-100', '2026-06-01', '', 'not_eligible'], [12, 'Lanternway Benefits', 'LWB5521944', '', '2026-01-01', '', 'pending'],
  [13, 'Pinwheel Health Plan', 'PWH4410315', 'G-102', '2026-01-01', '', 'verified'], [14, 'Juniper Oak Assurance', 'JOA90618', '', '2026-01-01', '', 'verified'],
  [15, 'Copperleaf Mutual', 'CLM779006', '', '2026-04-01', '', 'pending'], [16, 'Lanternway Benefits', 'LWB5522011', 'LW-22', '2026-01-01', '', 'verified'],
  [17, 'Juniper Oak Assurance', 'JOA90702', '', '2026-09-01', '', 'verified'], [18, 'Pinwheel Health Plan', 'PWH4410402', '', '2025-01-01', '2026-11-30', 'expired'],
  [20, 'Copperleaf Mutual', 'CLM779120', '', '2026-01-01', '', 'verified'], [22, 'Lanternway Benefits', 'LWB5522300', '', '2026-01-01', '', 'verified'],
  [23, 'Pinwheel Health Plan', 'PWH4410518', 'G-100', '2026-01-01', '', 'verified'], [24, 'Juniper Oak Assurance', 'JOA90844', '', '2026-01-01', '', 'verified'],
  [25, 'Copperleaf Mutual', 'CLM779388', '', '2025-01-01', '2026-11-30', 'pending'], [27, 'Lanternway Benefits', 'LWB5522781', '', '2026-08-01', '', 'pending'],
  [28, 'Pinwheel Health Plan', 'PWH4410633', '', '2026-01-01', '', 'verified'],
];
// Restricted records. 9: active consent for Billing. 14: no consent. 16: withdrawn. 20: last valid day today. 24: expired yesterday.
const RESTRICTED = [9, 14, 16, 20, 24];
const CONSENTS: [number, string, string, string, string, string?][] = [
  [9, 'billing', '2026-12-08', '2027-03-31', 'Signed form'], [16, 'billing,viewer', '2026-11-05', '2027-05-05', 'In person', 'Patient asked to stop sharing by phone.'],
  [20, 'billing,viewer', '2026-12-01', '2026-12-14', 'Signed form'], [24, 'billing,viewer', '2026-11-17', '2026-12-13', 'Recorded call'],
];

export function resetDemo(anchor = process.env.DEMO_ANCHOR ?? DEFAULT_ANCHOR) {
  cachedHash ||= hashPassword(DEMO_PASSWORD, 'wrenfield-fictional-demo');
  tx(() => {
    for (const t of [...TABLES].reverse()) db.exec(`DELETE FROM ${t}`);
    run(`INSERT INTO meta VALUES ('anchor', ?), ('started', ?)`, anchor, String(Date.now()));
    USERS.forEach(([username, name, role, active], i) => run('INSERT INTO users (id, username, name, role, active, password) VALUES (?,?,?,?,?,?)', i + 1, username, name, role, active, cachedHash));
    run(`INSERT INTO facilities VALUES (1, 'Riverside', 'America/New_York'), (2, 'Mesa', 'America/Phoenix')`);
    run(`INSERT INTO rooms VALUES (1, 1, 'Admission Suite A'), (2, 1, 'Admission Suite B'), (3, 1, 'Assessment Room 1'), (4, 2, 'Admission Suite M1'), (5, 2, 'Assessment Room M2')`);
    PROVIDERS.forEach(([name, kind, active], i) => run('INSERT INTO providers VALUES (?,?,?,?)', i + 1, name, kind, active));

    const at = (date: string, time: string) => toUtc(date, time, 'America/New_York')!.toUTC().toISO()!;
    const plus = (iso: string, hours: number) => new Date(Date.parse(iso) + hours * 36e5).toISOString();
    type Entry = { at: string; user: number; action: string; entity: string; ref: string; patient: number | null; referral: number | null; changes?: object[]; reason?: string };
    const log: Entry[] = [];

    PATIENTS.forEach(([first, last, dob], i) => {
      const id = i + 1;
      const first_ref = REFERRALS.find((r) => r[0] === id);
      const created = at(first_ref ? first_ref[4] : '2026-12-02', '09:00');
      const by = first_ref?.[7].by === 2 ? 2 : 1;
      run('INSERT INTO patients (id, mrn, first_name, last_name, dob, phone, email, address, emergency_contact, restricted, created_at, created_by, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        id, `WF-${10000 + id}`, first, last, dob, `20255501${String(id).padStart(2, '0')}`, `patient${String(id).padStart(2, '0')}@example.com`, `${10 + id * 7} Invented Lane, Sampletown`, '', RESTRICTED.includes(id) ? 1 : 0, created, by, created, by);
      log.push({ at: created, user: by, action: 'Created', entity: 'Patient', ref: `WF-${10000 + id}`, patient: id, referral: null });
      if (RESTRICTED.includes(id)) log.push({ at: plus(created, 1.2), user: 4, action: 'Restricted', entity: 'Patient', ref: `WF-${10000 + id}`, patient: id, referral: null, reason: 'Patient asked for limited access to the record.' });
    });

    REFERRALS.forEach(([patient, provider, prog, facility, received, status, reason, x], i) => {
      const id = i + 1;
      const ref = `REF-${1000 + id}`;
      const by = x.by ?? 1;
      const decider = x.decider ?? (id % 2 ? 3 : 4);
      const created = at(received, '09:20');
      const decided = plus(created, received >= '2026-12-12' ? 6 : 25);
      const wasDecided = !['pending', 'withdrawn'].includes(status);
      const updated = wasDecided ? decided : created;
      run(`INSERT INTO referrals (id, ref, patient_id, source_type, provider_id, clinician_id, programme, facility_id, priority, funding, received_date, reason, status, status_reason, decided_by, decided_at, created_at, created_by, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, ref, patient, provider <= 5 ? 'external' : 'internal', provider, x.clin ?? null, PR[prog], facility, x.urgent ? 'urgent' : 'routine', x.self ? 'self_pay' : 'insurance', received, reason, status, x.reason ?? '', wasDecided ? decider : null, wasDecided ? decided : null, created, by, updated, wasDecided ? decider : by);
      const push = (when: string, user: number, action: string, before: string, after: string, why = '') => log.push({ at: when, user, action, entity: 'Referral', ref, patient, referral: id, reason: why, changes: [{ field: 'status', before, after }] });
      push(created, by, 'Created', '', 'Pending approval');
      if (status === 'rejected') push(decided, decider, 'Rejected', 'Pending approval', 'Rejected', x.reason);
      if (status === 'withdrawn') push(plus(created, 30), 1, 'Withdrawn', 'Pending approval', 'Withdrawn', x.reason);
      if (wasDecided && status !== 'rejected') push(decided, decider, 'Approved', 'Pending approval', 'Approved');
      if (x.note) {
        run('INSERT INTO notes (referral_id, body, created_by, created_at) VALUES (?,?,5,?)', id, x.note, plus(created, 5));
        log.push({ at: plus(created, 5), user: 5, action: 'Clinical note added', entity: 'Clinical note', ref, patient, referral: id });
      }
      if (id % 3 === 0) run('INSERT INTO documents (referral_id, type, title, received_date, created_by, created_at) VALUES (?,?,?,?,?,?)', id, 'Referral letter', `Letter received with ${ref}`, received, by, created);
      if (x.appt) {
        const [room, date, time, minutes] = x.appt;
        const zone = room >= 4 ? 'America/Phoenix' : 'America/New_York';
        const start = toUtc(date, time, zone)!;
        const booked = plus(decided, 2);
        run('INSERT INTO appointments (referral_id, room_id, start_utc, end_utc, duration, created_by, created_at) VALUES (?,?,?,?,?,1,?)', id, room, start.toUTC().toISO()!, start.plus({ minutes }).toUTC().toISO()!, minutes, booked);
        const roomRow = get('SELECT ro.name, f.name AS facility FROM rooms ro JOIN facilities f ON f.id = ro.facility_id WHERE ro.id = ?', room)!;
        log.push({ at: booked, user: 1, action: 'Booked', entity: 'Appointment', ref, patient, referral: id, changes: [{ field: 'appointment', before: '', after: `${start.toFormat('yyyy-MM-dd HH:mm ZZZZ')}, ${roomRow.name}, ${roomRow.facility}` }] });
        push(booked, 1, 'Scheduled', 'Approved', 'Scheduled');
        if (['admitted', 'discharged'].includes(status)) push(start.toUTC().toISO()!, 3, 'Admitted', 'Scheduled', 'Admitted');
        if (status === 'discharged') push(plus(start.toUTC().toISO()!, 24 * 28), 3, 'Discharged', 'Admitted', 'Discharged', 'Completed programme');
      }
    });

    POLICIES.forEach(([patient, payer, member, group, start, end, status], i) => {
      const created = plus(get('SELECT created_at FROM patients WHERE id = ?', patient)!.created_at, 0.5);
      const checked = status === 'pending' ? null : plus(created, 20);
      const [first, last] = PATIENTS[patient - 1];
      run('INSERT INTO policies (id, patient_id, payer, member_id, holder, group_no, start_date, end_date, status, status_at, status_by, created_at, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)', i + 1, patient, payer, member, `${first} ${last}`, group, start, end, status, checked, checked ? 6 : null, created);
      log.push({ at: created, user: 1, action: 'Policy added', entity: 'Policy', ref: `WF-${10000 + patient}`, patient, referral: null, changes: [{ field: 'member_id', before: '', after: member }, { field: 'verification', before: '', after: 'Pending' }] });
    });
    CONSENTS.forEach(([patient, scope, granted, expires, method, withdrawn]) => {
      const created = at(granted, '11:00');
      run('INSERT INTO consents (patient_id, scope, granted_on, expires_on, method, withdrawn_at, withdrawn_reason, created_by, created_at) VALUES (?,?,?,?,?,?,?,1,?)', patient, scope, granted, expires, method, withdrawn ? at('2026-12-04', '16:10') : null, withdrawn ?? '', created);
      log.push({ at: created, user: 1, action: 'Consent recorded', entity: 'Consent', ref: `WF-${10000 + patient}`, patient, referral: null, reason: `${scope.split(',').map((r) => ROLE_LABEL[r as Role]).join(', ')}; ${granted} to ${expires}` });
      if (withdrawn) log.push({ at: at('2026-12-04', '16:10'), user: 1, action: 'Consent withdrawn', entity: 'Consent', ref: `WF-${10000 + patient}`, patient, referral: null, reason: withdrawn });
    });

    const names = USERS.map((u) => u[0]);
    log.map((e, i) => ({ e, i })).sort((a, b) => a.e.at.localeCompare(b.e.at) || a.i - b.i).forEach(({ e }) =>
      run('INSERT INTO audit (at, user_id, username, action, entity, ref, patient_id, referral_id, changes, reason) VALUES (?,?,?,?,?,?,?,?,?,?)', e.at, e.user, names[e.user - 1], e.action, e.entity, e.ref, e.patient, e.referral, JSON.stringify(e.changes ?? []), e.reason ?? ''));
  });
}
export const isSeeded = () => Boolean(get(`SELECT value FROM meta WHERE key = 'anchor'`));
