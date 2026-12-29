// Actual results of the ten cases in the sample pack, one short text per step.
// Each text names the passages of the execution record that prove it. If a passage is missing in the latest record, the build stops.
const S = (text, ...proof) => ({ text, proof });
export const PACK_RESULTS = {
  'RB-03': [
    S('No clinical text on the page or in the data it receives.', 'Referral page: clinical texts found: none', 'Data received by the page: clinical texts found: none'),
    S('0 referrals for the marker.', '0 referrals'),
    S('11 columns, none of them clinical. No clinical text.', 'columns: [referral, patient, patient_number, source, referring_provider, programme, facility, priority, received_date, status, assigned_clinician]', 'Referral list export: clinical texts found: none'),
    S('No clinical text in the print view.', 'Print view: clinical texts found: none'),
    S('No clinical text in the report or its export.', 'Referral report on screen: clinical texts found: none', 'Referral report export: clinical texts found: none'),
    S('The export of the Clinician contains both texts.', '[NOTE-MARKER-7731, travels from another state]'),
  ],
  'CON-02': [
    S('Without a reason: "Reason is required." With a reason: "Withdrawn".', 'Withdrawal without a reason: Reason is required.', 'Coordinator: Withdrawn'),
    S('The open record shows "Record not available" after the reload.', 'after reload: Record not available'),
    S('REF-1026 was in the saved report before. Afterwards it is in neither the report nor the export.', 'before the withdrawal contains REF-1026: true', 'on screen contains REF-1026: false', 'export contains REF-1026: false'),
  ],
  'SCH-05': [
    S('All four show Wed 16 Dec, 23:30 EST. The browser ran in the time zone Asia/Karachi.', 'Browser time zone: Asia/Karachi', 'Dashboard: Quillfeather, Ines Admission Suite A, Riverside Wed 16 Dec 2026 23:30 EST', 'Schedule, column: Wed 16 Dec 23:30', 'Referral: Appointments Wed 16 Dec 2026, 23:30', 'Patient record: Appointments Wed 16 Dec 2026, 23:30'),
    S('Listed with 16 Dec 2026, 23:30 EST.', 'Report for 16 December: 16 Dec 2026 23:30'),
    S('The exported row contains 2026-12-16, 23:30 and EST.', '2026-12-16 23:30 EST'),
    S('Date, time and zone stand together in the printed PDF.', 'date, time and zone in one row: true'),
    S('Not listed for 17 December.', 'Listed in the report for 17 December: false'),
  ],
  'ADM-09': [
    S('Refused both times: "No verified insurance policy that is valid today." The referral shows "Verified, not valid today".', 'cover starts on 1 January 2027: refused: No verified insurance policy that is valid today', 'cover ended yesterday: refused: No verified insurance policy that is valid today', 'Verified, not valid today'),
    S('REF-1012 admitted.', 'REF-1012, today and verified: Admitted'),
    S('REF-1013 refused: "No verified insurance policy that is valid today."', 'REF-1013, today, policy pending: refused: No verified insurance policy'),
    S('REF-1014 refused: "The appointment is on Wed 16 Dec 2026. Admission is possible from that date."', 'The appointment is on Wed 16 Dec 2026. Admission is possible from that date.'),
    S('No Admit button on REF-1019. The direct request was refused because of the status.', 'Admit control on REF-1019: 0', 'Direct request for REF-1019: wrong_status'),
    S('REF-1022, self-pay, admitted.', 'REF-1022, self-pay, booked today: Admitted'),
  ],
  'SCH-03': [
    S('User B reads: "Admission Suite A is already booked from 09:00 to 10:00 EST on Mon 21 Dec 2026 (REF-1019)."', 'User A: booked', 'User B: Admission Suite A is already booked from 09:00 to 10:00 EST on Mon 21 Dec 2026 (REF-1019).'),
    S('One request accepted, nine refused.', 'accepted, refused: [1, 9]'),
    S('One appointment in each slot.', '[1, 1]'),
  ],
  'SCH-06': [
    S('All four refused: "Admission Suite B is already booked from 11:00 to 13:00 EST on Fri 18 Dec 2026 (REF-1017)."', '10:30 for 60 minutes: Admission Suite B is already booked from 11:00 to 13:00', '11:00 for 120 minutes: Admission Suite B is already booked', '11:30 for 30 minutes: Admission Suite B is already booked', '12:45 for 30 minutes: Admission Suite B is already booked'),
    S('Booked.', '10:30 for 30 minutes: booked'),
    S('Booked.', '13:00 for 30 minutes: booked'),
  ],
  'INS-05': [
    S('All four variants refused: "This patient already has a Copperleaf Mutual policy with member identifier CLM778201 (status: Verified)."', '"CLM778201 ": This patient already has', '" CLM778201": This patient already has', '"clm778201": This patient already has', '"CLM778201": This patient already has', '(status: Verified)'),
    S('Refused: "Choose a payer."', '422 Choose a payer.'),
    S('One policy: CLM778201, "Verified".', 'Policies of the patient: ["CLM778201" Verified]'),
  ],
  'ADM-13': [
    S('Saved.', 'Intake Coordinator changed both'),
    S('Refused: "Imogen Fairweather changed this referral after you opened it. Close this dialog, read the current details and then decide."', 'Imogen Fairweather changed this referral after you opened it. Close this dialog, read the current details and then decide.'),
    S('Shown: Outpatient Assessment, Mesa. Before the change the manager saw Residential Programme, Riverside.', '[Outpatient Assessment, Mesa, Pending approval]', '[Residential Programme, Riverside]'),
    S('Refused: "A note or a booking was added or changed after you opened it."', 'A note or a booking was added or changed after you opened it.'),
    S('The new note is shown. The referral is approved.', 'The new note is shown after closing the dialog', 'Approval of the current details: Approved'),
  ],
  'PAT-11': [
    S('"This patient may already exist" with a link to WF-10002. The stored name is still Larkspur.', 'Warning: This patient may already exist', 'Link: /patients/WF-10002', 'Stored name: Larkspur'),
    S('Saved: Odette Larkspur, 4 Changed Lane.', 'Only the address changed: [Odette Larkspur, 4 Changed Lane]'),
    S('Saved as Bram Thistlewood.', 'Saved with a reason: Bram Thistlewood'),
    S('The history shows old and new values and the reason "Different person, passport checked."', 'Different person, passport checked.', 'Larkspur → Thistlewood'),
  ],
  'REP-10': [
    S('The field was not cleared. No error appeared while typing.', 'errors while typing: [2026-12-12, none]'),
    S('The field contains 2026-12-12. The report is filtered: "From: 12 Dec 2026".', '[2026-12-12, none]', 'Filters: From: 12 Dec 2026'),
    S('The audit log is filtered from 2026-12-12.', '?from=2026-12-12'),
    S('"Filters: none".', 'Report after deleting the date: Filters: none'),
  ],
};
/** Returns the short texts of a case after checking them against its latest record. */
export function shortResults(c) {
  const list = PACK_RESULTS[c.id]; if (!list) return null;
  if (list.length !== c.expected.length) throw new Error(`${c.id}: ${list.length} short results for ${c.expected.length} expected results`);
  for (const s of list) for (const p of s.proof) if (!c.last?.actual.includes(p)) throw new Error(`${c.id}: the record does not contain "${p}"`);
  return list.map((s) => s.text);
}
