// Controlled faults for the separate teaching build (npm run start:faulty).
// The normal application never calls enableFaults(), and no setting, address or screen can switch a fault on.

export const FAULTS = {
  'CF-01': 'Referral export for Billing Users contains a clinical notes column',
  'CF-02': 'Spaces around a member identifier are not removed, so a duplicate policy is accepted',
  'CF-03': 'Room conflict check compares start times only, so partly overlapping bookings are accepted',
  'CF-04': 'Appointment report and its export show the UTC date instead of the facility date',
  'CF-05': 'Contact phone can be left empty when a patient is created',
  'CF-06': 'Dashboard figure for pending approvals also counts rejected referrals',
  'CF-07': 'Referral report leaves out the last day of the date range',
  'CF-08': 'Role is fixed at login, so a role change does not reach open sessions',
  'CF-09': 'A rejected referral can be approved without being resubmitted',
  'CF-10': 'Saved reports ignore a consent that was withdrawn',
} as const;
export type FaultId = keyof typeof FAULTS;

const active = new Set<FaultId>();
export const enableFaults = (ids: FaultId[]) => ids.forEach((id) => active.add(id));
export const faulty = (id: FaultId) => active.has(id);
export const isFaultyBuild = () => active.size > 0;
