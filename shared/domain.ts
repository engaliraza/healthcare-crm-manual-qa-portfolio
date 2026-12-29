// Rules shared by the server and the browser. The server is always the authority; the browser uses them for early feedback.

export const ROLES = ['intake', 'manager', 'clinician', 'billing', 'viewer', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  intake: 'Intake Coordinator', manager: 'Admissions Manager', clinician: 'Clinician',
  billing: 'Billing User', viewer: 'Records Viewer', admin: 'System Administrator',
};

const P = {
  'patient.view': ['intake', 'manager', 'clinician', 'billing', 'viewer'],
  'patient.edit': ['intake', 'manager'],
  'patient.restrict': ['manager'],
  'referral.view': ['intake', 'manager', 'clinician', 'billing', 'viewer'],
  'referral.edit': ['intake', 'manager'],
  'referral.reason': ['intake', 'manager', 'clinician'],
  'referral.decide': ['manager'],
  'referral.admit': ['manager'],
  'document.view': ['intake', 'manager', 'clinician', 'viewer'],
  'document.add': ['intake', 'manager', 'clinician'],
  'note.view': ['manager', 'clinician'],
  'note.add': ['clinician'],
  'schedule.view': ['intake', 'manager', 'clinician', 'viewer'],
  'schedule.edit': ['intake', 'manager'],
  'insurance.view': ['intake', 'manager', 'billing'],
  'insurance.edit': ['intake', 'manager'],
  'insurance.verify': ['billing'],
  'consent.view': ['intake', 'manager', 'clinician'],
  'consent.edit': ['intake', 'manager'],
  'report.referrals': ['intake', 'manager', 'billing', 'viewer'],
  'report.appointments': ['intake', 'manager', 'viewer'],
  'report.insurance': ['manager', 'billing'],
  'user.manage': ['admin'],
  'audit.view': ['admin'],
  'demo.reset': ['admin'],
} satisfies Record<string, Role[]>;
export type Permission = keyof typeof P;
export const can = (role: Role, permission: Permission) => (P[permission] as Role[]).includes(role);
/** Roles that see restricted records without a consent. */
export const ALWAYS_SEES_RESTRICTED: Role[] = ['intake', 'manager', 'clinician'];
export const CONSENT_ROLES: Role[] = ['billing', 'viewer'];

export const REFERRAL_STATUS = {
  pending: 'Pending approval', approved: 'Approved', scheduled: 'Scheduled', admitted: 'Admitted',
  discharged: 'Discharged', rejected: 'Rejected', withdrawn: 'Withdrawn',
} as const;
export type ReferralStatus = keyof typeof REFERRAL_STATUS;
export const OPEN_STATUSES: ReferralStatus[] = ['pending', 'approved', 'scheduled', 'admitted'];

export type Action = 'approve' | 'reject' | 'resubmit' | 'withdraw' | 'admit' | 'discharge';
export const TRANSITIONS: Record<Action, { from: ReferralStatus[]; to: ReferralStatus; permission: Permission; label: string }> = {
  approve: { from: ['pending'], to: 'approved', permission: 'referral.decide', label: 'Approve' },
  reject: { from: ['pending'], to: 'rejected', permission: 'referral.decide', label: 'Reject' },
  resubmit: { from: ['rejected'], to: 'pending', permission: 'referral.edit', label: 'Resubmit' },
  withdraw: { from: ['pending', 'rejected', 'approved', 'scheduled'], to: 'withdrawn', permission: 'referral.edit', label: 'Withdraw' },
  admit: { from: ['scheduled'], to: 'admitted', permission: 'referral.admit', label: 'Admit' },
  discharge: { from: ['admitted'], to: 'discharged', permission: 'referral.admit', label: 'Discharge' },
};

export const POLICY_STATUS = { pending: 'Pending', verified: 'Verified', not_eligible: 'Not eligible', expired: 'Expired' } as const;
export type PolicyStatus = keyof typeof POLICY_STATUS;
export const POLICY_TRANSITIONS: Record<PolicyStatus, PolicyStatus[]> = {
  pending: ['verified', 'not_eligible'], verified: ['expired'], not_eligible: ['pending'], expired: ['pending'],
};

export const SOURCE = { external: 'External provider', internal: 'Internal department' } as const;
export const PRIORITY = { routine: 'Routine', urgent: 'Urgent' } as const;
export const FUNDING = { insurance: 'Insurance', self_pay: 'Self-pay' } as const;
export const PROGRAMMES = ['Residential Programme', 'Partial Day Programme', 'Intensive Outpatient', 'Outpatient Assessment'] as const;
export const PAYERS = ['Pinwheel Health Plan', 'Copperleaf Mutual', 'Lanternway Benefits', 'Juniper Oak Assurance'] as const;
export const DOCUMENT_TYPES = ['Referral letter', 'Insurance card copy', 'Medication list', 'Previous assessment', 'Identity document'] as const;
export const DISCHARGE_OUTCOMES = ['Completed programme', 'Transferred to another provider', 'Left before completion'] as const;
export const CONSENT_METHODS = ['Signed form', 'Recorded call', 'In person'] as const;
export const DURATIONS = [30, 60, 90, 120] as const;
export const BOOKING_WINDOW_DAYS = 180;
export const ORG_ZONE = 'America/New_York';

export type FieldErrors = Record<string, string>;
export const clean = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, ' ');
export const cleanText = (v: unknown) => String(v ?? '').trim();
export const nameKey = (v: unknown) => clean(v).toLocaleLowerCase('en');
export const phoneDigits = (v: unknown) => {
  const d = String(v ?? '').replace(/[\s().-]/g, '').replace(/^\+1/, '');
  return d;
};
export const formatPhone = (d: string) => (/^\d{10}$/.test(d) ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d);
export const memberKey = (v: unknown) => cleanText(v).toUpperCase();

export function isRealDate(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
export function shiftDate(iso: string, change: { years?: number; days?: number }) {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(Date.UTC(y + (change.years ?? 0), m - 1, d + (change.days ?? 0)));
  return x.toISOString().slice(0, 10);
}
export function ageOn(dob: string, today: string) {
  const [y, m, d] = dob.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validatePatient(v: Record<string, unknown>, today: string): FieldErrors {
  const e: FieldErrors = {};
  for (const [key, label] of [['first_name', 'First name'], ['last_name', 'Last name']] as const) {
    const s = clean(v[key]);
    if (!s) e[key] = `${label} is required.`;
    else if (s.length > 60) e[key] = `${label} can have at most 60 characters.`;
    else if (!NAME.test(s)) e[key] = `${label} can contain letters, spaces, hyphens, apostrophes and full stops only.`;
  }
  const dob = cleanText(v.dob);
  if (!dob) e.dob = 'Date of birth is required.';
  else if (!isRealDate(dob)) e.dob = 'Enter a real calendar date.';
  else if (dob > today) e.dob = 'Date of birth cannot be in the future.';
  else if (dob < shiftDate(today, { years: -120 })) e.dob = 'Date of birth cannot be more than 120 years ago.';
  const phone = phoneDigits(v.phone);
  if (!phone) e.phone = 'Contact phone is required.';
  else if (!/^\d{10}$/.test(phone)) e.phone = 'Enter a 10-digit phone number.';
  const email = cleanText(v.email);
  if (email && !EMAIL.test(email)) e.email = 'Enter an email address such as name@example.com.';
  return e;
}

export function validateReferral(v: Record<string, unknown>, today: string): FieldErrors {
  const e: FieldErrors = {};
  if (!v.source_type) e.source_type = 'Choose a source type.';
  if (!v.provider_id) e.provider_id = 'Choose the referring provider.';
  if (!v.programme) e.programme = 'Choose a programme.';
  if (!v.facility_id) e.facility_id = 'Choose a facility.';
  const received = cleanText(v.received_date);
  if (!received) e.received_date = 'Received date is required.';
  else if (!isRealDate(received)) e.received_date = 'Enter a real calendar date.';
  else if (received > today) e.received_date = 'Received date cannot be in the future.';
  else if (received < shiftDate(today, { days: -365 })) e.received_date = 'Received date cannot be more than 365 days ago.';
  const reason = cleanText(v.reason);
  if (!reason) e.reason = 'Reason for referral is required.';
  else if (reason.length < 10) e.reason = 'Reason for referral needs at least 10 characters.';
  else if (reason.length > 1000) e.reason = 'Reason for referral can have at most 1,000 characters.';
  return e;
}

export function validatePolicy(v: Record<string, unknown>): FieldErrors {
  const e: FieldErrors = {};
  if (!PAYERS.includes(v.payer as (typeof PAYERS)[number])) e.payer = 'Choose a payer.';
  const member = memberKey(v.member_id);
  if (!member) e.member_id = 'Member identifier is required.';
  else if (!/^[A-Z0-9]{6,15}$/.test(member)) e.member_id = 'Member identifier has 6 to 15 letters and digits, without spaces or symbols.';
  if (!clean(v.holder)) e.holder = 'Policy holder is required.';
  const start = cleanText(v.start_date);
  const end = cleanText(v.end_date);
  if (!start) e.start_date = 'Start date is required.';
  else if (!isRealDate(start)) e.start_date = 'Enter a real calendar date.';
  if (end && !isRealDate(end)) e.end_date = 'Enter a real calendar date.';
  else if (end && isRealDate(start) && end < start) e.end_date = 'End date cannot be before the start date.';
  return e;
}

export function checkLength(v: unknown, label: string, min: number, max: number): string | null {
  const s = cleanText(v);
  if (!s) return `${label} is required.`;
  if (s.length < min) return `${label} needs at least ${min} characters.`;
  if (s.length > max) return `${label} can have at most ${max} characters.`;
  return null;
}

/** Fields whose values are hidden from a role on every surface, including history. */
export const hiddenFields = (role: Role): string[] => (can(role, 'referral.reason') ? [] : ['reason']);
