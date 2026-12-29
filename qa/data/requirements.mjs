// Single source for the product requirements of the fictional "Wrenfield Admissions" CRM.
// Written before the application and the test cases. Documents, workbook and PDFs are generated from this file.
// These are invented product rules. They are not healthcare regulations and make no compliance statement.

export const PRODUCT = {
  name: 'Wrenfield Admissions',
  organisation: 'Wrenfield Recovery & Wellness (fictional)',
  tagline: 'Referral-to-admission CRM',
};

export const ROLES = [
  { id: 'intake', name: 'Intake Coordinator', purpose: 'Registers patients, records referrals and insurance details, books appointments.' },
  { id: 'manager', name: 'Admissions Manager', purpose: 'Decides referrals, admits and discharges, controls the restricted-record flag.' },
  { id: 'clinician', name: 'Clinician', purpose: 'Reads referrals and writes clinical notes.' },
  { id: 'billing', name: 'Billing User', purpose: 'Verifies insurance. Must not receive clinical information.' },
  { id: 'viewer', name: 'Records Viewer', purpose: 'View-only access to referrals, patients, schedule and two reports.' },
  { id: 'admin', name: 'System Administrator', purpose: 'Manages users, reads the audit log, resets the demonstration. No patient access.' },
];

export const MODULES = {
  AUT: 'Authentication and sessions',
  DSH: 'Dashboard',
  PAT: 'Patient management',
  REF: 'Intake and referral',
  ADM: 'Admissions decisions',
  SCH: 'Scheduling',
  INS: 'Insurance',
  CON: 'Consent restriction',
  REP: 'Reporting and exports',
  AUD: 'Audit history',
  USR: 'User administration',
  NFR: 'Usability and quality attributes',
};

export const BUSINESS_REQUIREMENTS = [
  { id: 'BR-01', title: 'One path from referral to admission', text: 'Every referral moves through one visible sequence of states, so staff always know what happens next and who owns it.' },
  { id: 'BR-02', title: 'Separation of duties', text: 'The person who records a referral is not the person who approves it. The person who enters insurance details is not the person who verifies them.' },
  { id: 'BR-03', title: 'Least information per role', text: 'Each role receives only the information it needs, on every surface: screens, search, counts, reports, exports, print and direct addresses.' },
  { id: 'BR-04', title: 'Reliable scheduling across two sites', text: 'Rooms and patients are never double-booked, and every appointment shows the correct local time of the facility.' },
  { id: 'BR-05', title: 'Trustworthy figures', text: 'Dashboard figures, on-screen reports and exports agree with each other and with the records behind them.' },
  { id: 'BR-06', title: 'Accountability', text: 'Every relevant change can be traced to a user, a time and a before-and-after value.' },
  { id: 'BR-07', title: 'Consent-aware access', text: 'Records that management has restricted are visible to supporting roles only while a recorded consent allows it.' },
  { id: 'BR-08', title: 'No lost work', text: 'Staff do not lose typed information because of a mistake, a timeout, a colleague\'s edit or a network failure.' },
];

const R = (id, br, priority, title, text) => ({ id, br, priority, title, text, module: id.startsWith('NFR') ? 'NFR' : id.split('-')[1] });

export const REQUIREMENTS = [
  // Authentication and sessions
  R('FR-AUT-01', 'BR-03', 'High', 'Log in with username and password', 'A user logs in with a username and password. A failed attempt shows one general message that does not say which of the two was wrong.'),
  R('FR-AUT-02', 'BR-03', 'Medium', 'Temporary lock after repeated failures', 'Five consecutive failed attempts lock the account for 5 minutes, also for the correct password. A successful login before the fifth failure resets the count.'),
  R('FR-AUT-03', 'BR-03', 'High', 'Logout ends the session', 'Logging out ends the session on the server. The Back button or a direct address then leads to the login page and shows no record data.'),
  R('FR-AUT-04', 'BR-08', 'High', 'Idle timeout keeps typed work', 'A session ends after 30 minutes without activity. The next action, including an export, asks the user to log in again on the same screen. Values typed in an open form are kept, also if a colleague changed the same record in the meantime.'),
  R('FR-AUT-05', 'BR-03', 'High', 'Deactivated accounts lose access', 'A deactivated account cannot log in, and any open session it has stops working on its next request.'),
  R('FR-AUT-06', 'BR-03', 'High', 'Role-specific navigation', 'The navigation shows only the screens the role may open. Opening the address of any other screen shows a "You do not have access" page and no data.'),
  R('FR-AUT-07', 'BR-03', 'Critical', 'Permissions are enforced on the server', 'A request outside the role is refused by the server even when it is sent directly, without the screen. Nothing changes and nothing is disclosed.'),

  // Dashboard
  R('FR-DSH-01', 'BR-05', 'High', 'Summary figures match their lists', 'Each summary figure on the dashboard equals the number of records in the list it links to, for the logged-in role.'),
  R('FR-DSH-02', 'BR-01', 'Medium', 'Pending approvals panel', 'The Admissions Manager sees referrals awaiting a decision, oldest first, with the number of days waiting.'),
  R('FR-DSH-03', 'BR-04', 'Medium', 'Upcoming appointments panel', 'Roles with schedule access see booked appointments that start within the next 7 times 24 hours, in facility time, earliest first. Cancelled appointments are not listed.'),
  R('FR-DSH-04', 'BR-05', 'Medium', 'Referral status chart', 'The chart shows the number of referrals in every status. The bars add up to all referrals the role can see.'),
  R('FR-DSH-05', 'BR-01', 'Medium', 'Actionable task list', 'The task list names work the role can act on, with a count and a link to the matching filtered list. A task with nothing to do is not shown.'),

  // Patients
  R('FR-PAT-01', 'BR-01', 'High', 'Create a patient with required fields', 'First name, last name, date of birth and contact phone are required. A refused save marks every missing field with its own message and creates nothing.'),
  R('FR-PAT-02', 'BR-01', 'Medium', 'Date of birth limits', 'The date of birth must be a real calendar date, not in the future and not more than 120 years ago. Today\'s date and exactly 120 years ago are accepted.'),
  R('FR-PAT-03', 'BR-01', 'Medium', 'Contact details format', 'The phone number must have 10 digits after spaces, dots, hyphens, brackets and a leading +1 are ignored. Email is optional; if entered it must have a valid form.'),
  R('FR-PAT-04', 'BR-01', 'High', 'Duplicate patient warning', 'If a patient with the same first name, last name and date of birth exists, ignoring case and extra spaces, the save stops with a warning that links to the existing record. This applies to new patients and to edits that change the name or date of birth. A second record is saved only after explicit confirmation with a reason of 10 to 300 characters.'),
  R('FR-PAT-05', 'BR-06', 'High', 'Edit a patient record', 'The Intake Coordinator and the Admissions Manager can edit patient details. The same validation applies as on creation and each changed field appears in the history.'),
  R('FR-PAT-06', 'BR-01', 'Medium', 'Search patients', 'Search matches any part of the first name, last name, full name, patient number or phone digits, ignoring case and surrounding spaces. No match shows an empty state with a way to clear the search.'),
  R('FR-PAT-07', 'BR-01', 'Low', 'Filter and sort patients', 'The list can be filtered by open referral and by restricted flag, and sorted by name, patient number, date of birth and last update in both directions.'),
  R('FR-PAT-08', 'BR-08', 'High', 'Concurrent edit protection', 'If the record was changed by someone else after the form was opened, the save is refused, the message names who changed it, the earlier change is kept and the typed values stay on the screen.'),
  R('FR-PAT-09', 'BR-01', 'Medium', 'Name characters', 'Names accept letters including accented letters, spaces, hyphens, apostrophes and full stops, up to 60 characters. Digits and other symbols are refused. Entered text is always shown as text and never run as markup.'),

  // Referrals
  R('FR-REF-01', 'BR-01', 'High', 'Create a referral', 'An Intake Coordinator or Admissions Manager creates a referral for an existing or a new patient. It is saved as "Pending approval" with creator, date and time, and appears in the approvals queue.'),
  R('FR-REF-02', 'BR-01', 'High', 'Referral required fields', 'Patient, source type, referring provider, programme, facility, received date and reason for referral are required. The received date is not in the future and not more than 365 days ago. Today is the current date in Eastern Time, also when the application stays open past midnight. The reason has 10 to 1,000 characters.'),
  R('FR-REF-03', 'BR-01', 'Medium', 'Source type controls the provider list', 'An external source offers external providers only and an internal source offers internal departments only. Changing the source type clears a provider that no longer fits. Inactive providers are not offered.'),
  R('FR-REF-04', 'BR-01', 'Medium', 'Assign a clinician', 'A clinician from the active internal list can be assigned or changed until the patient is admitted.'),
  R('FR-REF-05', 'BR-02', 'High', 'Details are locked after approval', 'Referral details can be edited only while the referral is "Pending approval" or "Rejected". After approval only the assigned clinician can change and, by an Admissions Manager with a reason, the funding.'),
  R('FR-REF-06', 'BR-01', 'Low', 'Document register', 'Received documents are listed with type, title (3 to 120 characters), received date (not in the future) and who logged them. This release records the entry only; the screen says that files are not uploaded.'),
  R('FR-REF-07', 'BR-03', 'Critical', 'Clinical information is limited to clinical and decision roles', 'Clinical notes of 10 to 4,000 characters are written by Clinicians and visible only to Clinicians and Admissions Managers. The reason for referral and all free-text reasons (decisions, withdrawals, cancellations) are visible to those roles and to Intake Coordinators. Billing Users and Records Viewers receive none of these on any surface.'),
  R('FR-REF-08', 'BR-01', 'High', 'Referral status model', 'A referral changes status only along the allowed transitions of the status model. Any other change is refused and the record stays as it was.'),
  R('FR-REF-09', 'BR-06', 'Medium', 'Referral history', 'Each status change is listed on the referral with user, date, time and, where one was given, the reason.'),
  R('FR-REF-10', 'BR-01', 'Medium', 'Find referrals', 'The list can be searched by referral number, patient name and patient number, filtered by status, source, priority and facility, and sorted by number, patient, programme, facility, priority, received date and status. The filters stay after a reload and when returning with the Back button.'),
  R('FR-REF-11', 'BR-01', 'Medium', 'One open referral per programme', 'A patient cannot have two open referrals (Pending approval, Approved, Scheduled or Admitted) for the same programme. The rule applies when a referral is created, edited or resubmitted.'),

  // Admissions decisions
  R('FR-ADM-01', 'BR-01', 'High', 'Approvals queue', 'The queue lists every referral in "Pending approval", oldest received first, for the Admissions Manager only.'),
  R('FR-ADM-02', 'BR-06', 'High', 'Approve a referral', 'Approval sets the status to "Approved", records approver, date and time, and removes the referral from the queue.'),
  R('FR-ADM-03', 'BR-06', 'High', 'Reject with a reason', 'Rejection requires a reason of 10 to 500 characters. The Intake Coordinator can read the reason on the referral.'),
  R('FR-ADM-04', 'BR-02', 'High', 'No decision on own referrals', 'An Admissions Manager cannot approve or reject a referral that they created, edited or resubmitted. The screen says why and another manager must decide.'),
  R('FR-ADM-05', 'BR-06', 'High', 'A decision is made once', 'If a referral was already decided in another session, a second decision is refused and the first decision, its user and its time are kept.'),
  R('FR-ADM-06', 'BR-01', 'Medium', 'Correct and resubmit', 'A rejected referral can be corrected and resubmitted with a note of 10 to 500 characters. It returns to "Pending approval" and the earlier rejection stays in the history.'),
  R('FR-ADM-07', 'BR-01', 'High', 'Admit a patient', 'A referral can be set to "Admitted" only from "Scheduled", only on or after the appointment date in facility time, and only if the patient has a policy with status "Verified" that is valid on that day, or the referral is marked as self-pay.'),
  R('FR-ADM-08', 'BR-01', 'Medium', 'Discharge a patient', 'Only an admitted referral can be discharged. A discharge outcome must be chosen.'),
  R('FR-ADM-09', 'BR-01', 'Medium', 'Withdraw a referral', 'A referral that is not admitted can be withdrawn with a reason of 10 to 500 characters. Booked appointments of that referral are cancelled in the same step.'),

  R('FR-ADM-10', 'BR-06', 'High', 'Decide on current details', 'A status change is refused if the details, clinical notes or bookings of the referral changed after the page was opened, as far as the role may see them. The message says what changed and asks the user to read the current details. (Added after exploratory testing, defect WF-008, and extended after review, WF-022.)'),

  // Scheduling
  R('FR-SCH-01', 'BR-04', 'High', 'Book an appointment', 'An approved referral can be booked with facility, room, date, start time and duration. The appointment appears on the schedule, the referral and the patient record, and the referral status becomes "Scheduled". The form offers every referral that can be booked and proposes its facility.'),
  R('FR-SCH-02', 'BR-02', 'High', 'No booking before approval', 'Booking is refused, from any path, unless the referral is "Approved" or "Scheduled".'),
  R('FR-SCH-03', 'BR-04', 'High', 'No overlapping room bookings', 'Two booked appointments cannot overlap in the same room. An appointment may start at the minute the previous one ends. Cancelled appointments do not block a room.'),
  R('FR-SCH-04', 'BR-04', 'High', 'No overlapping patient bookings', 'One patient cannot have two overlapping appointments, in any room or facility.'),
  R('FR-SCH-05', 'BR-04', 'Medium', 'Booking window and duration', 'The start must be in the future and at most 180 calendar days ahead (facility date), on a quarter hour. The duration is 30, 60, 90 or 120 minutes.'),
  R('FR-SCH-06', 'BR-04', 'High', 'Facility time everywhere', 'Appointment times are entered and shown in the local time of the facility with its zone abbreviation, on every screen, report, print and export, whatever the time zone of the browser. If clocks change during an appointment, both ends show their own abbreviation.'),
  R('FR-SCH-07', 'BR-04', 'Medium', 'Clock changes', 'A local time that does not exist because clocks go forward is refused with an explanation. A local time that occurs twice because clocks go back is booked as the first occurrence.'),
  R('FR-SCH-08', 'BR-06', 'Medium', 'Reschedule', 'Rescheduling releases the old slot, follows the same rules as booking and keeps the old and new time in the history. It is refused from a page that shows an outdated time.'),
  R('FR-SCH-09', 'BR-01', 'Medium', 'Cancel', 'Cancelling requires a reason of 5 to 300 characters and releases the slot. If no booked appointment remains, the referral returns to "Approved" and to the scheduling task list. A future booking can also be cancelled after admission; the referral status then stays as it is.'),
  R('FR-SCH-10', 'BR-04', 'High', 'Simultaneous booking', 'If two users save the same free slot at almost the same time, exactly one appointment exists afterwards and the other user sees a conflict message.'),

  // Insurance
  R('FR-INS-01', 'BR-01', 'High', 'Add an insurance policy', 'Payer, member identifier, policy holder and start date are required. Group number and end date are optional. A new policy has the status "Pending".'),
  R('FR-INS-02', 'BR-05', 'High', 'Member identifier format', 'Spaces before and after the member identifier are removed and letters are stored in capitals. It then has 6 to 15 letters and digits. Anything else is refused with a clear message.'),
  R('FR-INS-03', 'BR-05', 'High', 'No duplicate policy', 'A patient cannot have two policies with the same payer and the same member identifier, compared after the clean-up in FR-INS-02. The message names the existing policy.'),
  R('FR-INS-04', 'BR-01', 'High', 'Verification status model', 'Allowed changes: Pending to Verified or Not eligible; Verified to Expired; Not eligible to Pending; Expired to Pending. All others are refused.'),
  R('FR-INS-05', 'BR-02', 'High', 'Entering and verifying are separate', 'Only Billing Users change the verification status. Only Intake Coordinators and Admissions Managers add or correct policy details. Correcting the payer or member identifier of a verified policy returns it to "Pending" and removes the name of the person who verified it.'),
  R('FR-INS-06', 'BR-01', 'Medium', 'Policy dates', 'The end date is on or after the start date. A policy whose end date has passed cannot be set to "Verified".'),
  R('FR-INS-07', 'BR-01', 'Low', 'Insurance worklist', 'Billing Users see all policies they may access, filterable by verification status and payer, with pending policies one click away.'),
  R('FR-INS-08', 'BR-01', 'Medium', 'Status visible where it matters', 'Roles with access to insurance see the current verification status on the referral and on the booking form. A verified policy that is not valid today is named as such.'),

  // Consent
  R('FR-CON-01', 'BR-07', 'High', 'Restrict a record', 'An Admissions Manager can mark a patient as restricted, or remove the mark, with a reason of 10 to 300 characters.'),
  R('FR-CON-02', 'BR-07', 'Critical', 'Who sees a restricted record', 'Intake Coordinators, Admissions Managers and Clinicians always see restricted records. Billing Users and Records Viewers see one only while an active consent names their role.'),
  R('FR-CON-03', 'BR-07', 'Critical', 'Same rule on every surface', 'The restriction applies equally to lists, search, dashboard figures, reports, exports, saved reports and direct addresses. A direct address shows the same "Record not available" page as an identifier that does not exist.'),
  R('FR-CON-04', 'BR-07', 'High', 'Record a consent', 'A consent names at least one role, a granted date that is not in the future, an expiry date on or after it, and how it was obtained. A role can have only one active consent, so that a withdrawal really ends the access.'),
  R('FR-CON-05', 'BR-07', 'High', 'Consent expiry', 'A consent is active up to and including its expiry date (Eastern Time) and shows as "Expired" from the next day, without anyone changing it.'),
  R('FR-CON-06', 'BR-07', 'Critical', 'Consent withdrawal', 'Withdrawing a consent requires a reason of 5 to 300 characters and removes access immediately, including in sessions that are already open and in reports saved earlier.'),
  R('FR-CON-07', 'BR-07', 'Medium', 'Ended consents stay ended', 'A withdrawn or expired consent cannot be made active again. A new consent must be recorded.'),

  // Reporting
  R('FR-REP-01', 'BR-05', 'High', 'Referral status report', 'The report filters by received date, including both the first and the last day, by status and by facility. It shows counts per status and the matching rows.'),
  R('FR-REP-02', 'BR-05', 'High', 'Totals agree', 'The report total, the sum of its status counts and the number of rows in its CSV export are equal.'),
  R('FR-REP-03', 'BR-03', 'Critical', 'Exports follow the role', 'An export contains only the columns the role may see. A column that is not allowed is absent, not empty.'),
  R('FR-REP-04', 'BR-05', 'High', 'Exports follow the filter', 'An export contains every row that matches the current search and filters, not only the visible page, and no other rows.'),
  R('FR-REP-05', 'BR-05', 'Medium', 'Safe CSV content', 'Commas, quotation marks, line breaks and accented letters survive the export. A value that a spreadsheet could run as a formula is exported as plain text.'),
  R('FR-REP-06', 'BR-04', 'Medium', 'Appointment report', 'The report lists appointments by date range, facility and state. The date range uses the facility date.'),
  R('FR-REP-07', 'BR-05', 'Low', 'Printable reports', 'The print layout leaves out navigation and buttons and shows the title, filters, date produced and the role that produced it.'),
  R('FR-REP-08', 'BR-05', 'Medium', 'Saved reports', 'A user can save report filters under a name of 3 to 60 characters, used only once per user. Opening a saved report uses current data and the user\'s current permissions. Saved reports are private to their owner.'),
  R('FR-REP-09', 'BR-05', 'Low', 'Date range check', 'A start date later than the end date is refused with a message, and no misleading empty report is shown.'),
  R('FR-REP-10', 'BR-05', 'Medium', 'Insurance report', 'Billing Users and Admissions Managers can report on policies by verification status and payer.'),

  // Audit
  R('FR-AUD-01', 'BR-06', 'High', 'Changes are recorded', 'Creation, edits, status changes, decisions, bookings, consent changes, exports, role changes and logins are recorded with user, time and record number, and with before and after values for edits.'),
  R('FR-AUD-02', 'BR-06', 'Medium', 'History on the record', 'Patients and referrals have a history that lists their changes, newest first.'),
  R('FR-AUD-03', 'BR-03', 'High', 'History respects field access', 'History shows only values the reader\'s role may see. The text of a clinical note is never written to the audit log.'),
  R('FR-AUD-04', 'BR-06', 'Medium', 'Audit log', 'The System Administrator can read the audit log and filter it by user, action and date. Entries identify records by number, not by patient name, name the changed fields without patient values, and cannot be changed or deleted in the application.'),

  // User administration
  R('FR-USR-01', 'BR-03', 'High', 'Change a role', 'A role change applies to sessions that are already open, from their next request.'),
  R('FR-USR-02', 'BR-03', 'Medium', 'Activate and deactivate', 'The System Administrator can deactivate and reactivate other accounts, but cannot change their own role or deactivate their own account.'),
  R('FR-USR-03', 'BR-05', 'Medium', 'Repeatable demonstration data', 'After confirmation, the reset restores the starting data exactly and ends all sessions. Two resets give identical data.'),

  // Quality attributes
  R('NFR-01', 'BR-08', 'Medium', 'Responsive layout', 'Main screens are usable at widths of 1440, 1024, 768 and 390 pixels. The page itself never scrolls sideways; a wide table scrolls inside its own area.'),
  R('NFR-02', 'BR-08', 'Medium', 'Browser support', 'The main workflow works in current Chrome, Edge, Firefox and the WebKit engine.'),
  R('NFR-03', 'BR-08', 'High', 'Keyboard operation', 'Every control can be reached and used with the keyboard, focus is visible, and dialogs keep focus inside, close with Escape and return focus to the control that opened them.'),
  R('NFR-04', 'BR-08', 'Medium', 'Accessible labels and contrast', 'Fields have labels, errors are linked to their field, status is never shown by colour alone, and an automated axe-core scan reports no serious or critical issue on the main screens.'),
  R('NFR-05', 'BR-05', 'High', 'Data persistence', 'Saved data is still present after a page reload, a new login and a server restart.'),
  R('NFR-06', 'BR-08', 'High', 'Failure and double submit', 'A screen shows that it is loading, and a failed load can be repeated. If a save fails because the server cannot be reached, a message appears, typed values are kept and the user can try again. Pressing Save twice quickly creates one record. A Save button does not move while an answer is loading.'),
  R('NFR-07', 'BR-08', 'Medium', 'Unsaved changes warning', 'Leaving a form with unsaved changes asks for confirmation. Logging out and closing the login dialog after a timeout count as leaving. Leaving an unchanged form does not ask.'),
  R('NFR-08', 'BR-05', 'High', 'Controlled faults are separate', 'The normal application contains no active controlled fault, and no setting, address or screen can switch one on. The faulty build is started separately, uses its own port and data file, and shows a banner on every screen.'),
];

// Business rules: decision logic that several requirements rely on.
export const RULES = [
  { id: 'RULE-01', title: 'Allowed referral transitions', refs: ['FR-REF-08', 'FR-ADM-02', 'FR-ADM-03', 'FR-ADM-06', 'FR-ADM-07', 'FR-ADM-08', 'FR-ADM-09', 'FR-SCH-01', 'FR-SCH-09'], text: 'Pending approval → Approved, Rejected, Withdrawn. Rejected → Pending approval, Withdrawn. Approved → Scheduled (by booking), Withdrawn. Scheduled → Approved (last booking cancelled), Admitted, Withdrawn. Admitted → Discharged. Discharged and Withdrawn are final.' },
  { id: 'RULE-02', title: 'Own-referral rule', refs: ['FR-ADM-04'], text: 'Decision allowed = role is Admissions Manager AND the user has not created, edited or resubmitted the referral.' },
  { id: 'RULE-03', title: 'Admission gate', refs: ['FR-ADM-07'], text: 'Admission allowed = status is Scheduled AND facility date ≥ appointment date AND (a policy is Verified and today lies between its start and end date OR funding is Self-pay).' },
  { id: 'RULE-04', title: 'Overlap test', refs: ['FR-SCH-03', 'FR-SCH-04'], text: 'Two booked appointments overlap when each starts before the other ends. Touching end and start is not an overlap.' },
  { id: 'RULE-05', title: 'Restricted visibility', refs: ['FR-CON-02', 'FR-CON-03', 'FR-CON-05'], text: 'Visible = record is not restricted OR role is Intake Coordinator, Admissions Manager or Clinician OR an unwithdrawn consent names the role and granted date ≤ today ≤ expiry date.' },
  { id: 'RULE-06', title: 'Policy identity', refs: ['FR-INS-02', 'FR-INS-03'], text: 'Policy key = patient + payer + member identifier after trimming and capitalising.' },
  { id: 'RULE-07', title: 'Duplicate patient match', refs: ['FR-PAT-04'], text: 'Match = same date of birth AND same first and last name after trimming, reducing repeated spaces to one and ignoring case.' },
  { id: 'RULE-08', title: 'Clinical information access', refs: ['FR-REF-07', 'FR-REP-03', 'FR-AUD-03'], text: 'Clinical notes: Clinician, Admissions Manager. Reason for referral and all other free-text reasons: the same two roles and Intake Coordinator. No other role, on any surface.' },
];

// Role-permission matrix. F = full (create/change), V = view, – = no access. Test cases use this table as expected behaviour.
export const MATRIX = [
  // area, intake, manager, clinician, billing, viewer, admin, note
  ['Dashboard (role-specific)', 'V', 'V', 'V', 'V', 'V', 'V', ''],
  ['Patients: view', 'V', 'V', 'V', 'V', 'V', '–', 'Restricted records follow RULE-05'],
  ['Patients: create and edit', 'F', 'F', '–', '–', '–', '–', ''],
  ['Patients: set restricted flag', '–', 'F', '–', '–', '–', '–', ''],
  ['Referrals: view', 'V', 'V', 'V', 'V', 'V', '–', ''],
  ['Referrals: create, edit, resubmit, withdraw', 'F', 'F', '–', '–', '–', '–', ''],
  ['Reason for referral', 'F', 'F', 'V', '–', '–', '–', 'RULE-08'],
  ['Referrals: approve and reject', '–', 'F', '–', '–', '–', '–', 'Not own referrals, RULE-02'],
  ['Referrals: admit and discharge', '–', 'F', '–', '–', '–', '–', ''],
  ['Referrals: change funding after approval', '–', 'F', '–', '–', '–', '–', ''],
  ['Document register', 'F', 'F', 'F', '–', 'V', '–', ''],
  ['Clinical notes', '–', 'V', 'F', '–', '–', '–', 'RULE-08'],
  ['Schedule', 'F', 'F', 'V', '–', 'V', '–', ''],
  ['Insurance: policy details', 'F', 'F', '–', 'V', '–', '–', ''],
  ['Insurance: verification status', 'V', 'V', '–', 'F', '–', '–', 'BR-02'],
  ['Consent records', 'F', 'F', 'V', '–', '–', '–', ''],
  ['Referral list export', 'V', 'V', 'V', 'V', 'V', '–', 'Columns follow the role'],
  ['Report: referral status', 'V', 'V', '–', 'V', 'V', '–', ''],
  ['Report: appointments', 'V', 'V', '–', '–', 'V', '–', ''],
  ['Report: insurance', '–', 'V', '–', 'V', '–', '–', ''],
  ['Users', '–', '–', '–', '–', '–', 'F', ''],
  ['Audit log', '–', '–', '–', '–', '–', 'V', ''],
  ['Reset demonstration data', '–', '–', '–', '–', '–', 'F', ''],
];

const S = (id, role, want, why, reqs, criteria) => ({ id, role, want, why, reqs, criteria });
export const STORIES = [
  S('US-01', 'Intake Coordinator', 'record a referral from an outside provider in one form', 'the caller does not have to wait while I switch screens', ['FR-REF-01', 'FR-REF-02', 'FR-REF-03', 'FR-PAT-01'], [
    'Given I am on New referral, when I complete the required fields for a new patient and save, then the referral has the status "Pending approval" and shows my name, the date and the time.',
    'Given a required field is empty, when I save, then nothing is created and each missing field has its own message.',
    'Given I choose the source "External", then only active external providers are offered.']),
  S('US-02', 'Intake Coordinator', 'be warned when a patient already exists', 'we keep one record per person', ['FR-PAT-04'], [
    'Given a patient with the same name and date of birth exists, when I save the same details with different capitals or extra spaces, then I see a warning with a link to the existing record.',
    'Given the warning, when I choose to create a separate record without giving a reason, then it is refused.']),
  S('US-03', 'Admissions Manager', 'decide referrals from one queue, oldest first', 'nobody waits longer than necessary', ['FR-ADM-01', 'FR-ADM-02', 'FR-ADM-03', 'FR-DSH-02'], [
    'Given a pending referral created by someone else, when I approve it, then it leaves the queue and shows my name, the date and the time.',
    'Given I reject without a reason, then the rejection is refused.']),
  S('US-04', 'Admissions Manager', 'be prevented from approving my own referrals', 'decisions have a second pair of eyes', ['FR-ADM-04', 'FR-ADM-05'], [
    'Given a referral that I created, then no Approve or Reject action is offered and the screen says why.',
    'Given a direct approval request for my own referral, then it is refused and the status does not change.']),
  S('US-05', 'Intake Coordinator', 'correct and resubmit a rejected referral', 'a small mistake does not mean starting again', ['FR-ADM-06', 'FR-REF-05', 'FR-REF-09'], [
    'Given a rejected referral, when I correct it and resubmit with a note, then it returns to the queue and the first rejection is still in the history.']),
  S('US-06', 'Intake Coordinator', 'book an admission appointment without clashes', 'rooms and patients are never double-booked', ['FR-SCH-01', 'FR-SCH-03', 'FR-SCH-04', 'FR-SCH-10'], [
    'Given a booking from 10:00 to 11:00, when I book the same room at 10:30, then it is refused with the time of the clash.',
    'Given the same booking, when I book the room at 11:00, then it is accepted.']),
  S('US-07', 'Intake Coordinator', 'see appointment times as the facility sees them', 'a late-evening arrival is not expected on the wrong day', ['FR-SCH-06', 'FR-SCH-07', 'FR-REP-06'], [
    'Given my computer uses another time zone, when I open an appointment at 23:30 facility time, then every screen, report and export shows 23:30 and the same date.']),
  S('US-08', 'Billing User', 'verify insurance without seeing clinical information', 'I can do my work and patients keep their privacy', ['FR-INS-04', 'FR-INS-05', 'FR-REF-07', 'FR-REP-03'], [
    'Given a pending policy, when I set it to "Verified", then the change shows my name and the time.',
    'Given a referral with a clinical note, when I open, search, print or export it, then neither the note nor the reason for referral appears anywhere.']),
  S('US-09', 'Billing User', 'have one policy record per member identifier', 'the status I verified is the status everyone sees', ['FR-INS-02', 'FR-INS-03'], [
    'Given a policy "DEMO12345", when "demo12345 " with a trailing space is entered for the same patient and payer, then no second policy is created.']),
  S('US-10', 'Clinician', 'write clinical notes on a referral', 'the admission decision is based on clinical information', ['FR-REF-07', 'FR-AUD-03'], [
    'Given I save a note, then Clinicians and Admissions Managers can read it and the audit log records that a note was added, without its text.']),
  S('US-11', 'Admissions Manager', 'restrict a sensitive record', 'supporting roles see it only with consent', ['FR-CON-01', 'FR-CON-02', 'FR-CON-03', 'FR-CON-06'], [
    'Given a restricted record without consent, when a Billing User opens its address, then the page is the same as for a record that does not exist.',
    'Given a consent is withdrawn, when the Billing User reloads the open record, then it is no longer available.']),
  S('US-12', 'Admissions Manager', 'report on referrals for a period and export the same rows', 'the figures I present can be checked', ['FR-REP-01', 'FR-REP-02', 'FR-REP-04'], [
    'Given referrals on the first and the last day of the range, then both are included on screen and in the export.']),
  S('US-13', 'Admissions Manager', 'admit a patient only when the conditions are met', 'we do not admit without a booking or cover', ['FR-ADM-07', 'FR-ADM-08'], [
    'Given a scheduled referral for today with a verified policy, when I admit, then the status is "Admitted".',
    'Given the policy is still pending and the referral is not self-pay, then the admission is refused with the reason.']),
  S('US-14', 'System Administrator', 'change or remove a user\'s access at once', 'people who change jobs do not keep old access', ['FR-USR-01', 'FR-USR-02', 'FR-AUT-05'], [
    'Given a user has a page open, when I change the role, then the next action in that page follows the new role.']),
  S('US-15', 'Intake Coordinator', 'keep what I typed when something goes wrong', 'I do not have to ask the caller again', ['FR-AUT-04', 'FR-PAT-08', 'NFR-06', 'NFR-07'], [
    'Given my session ended while I was typing, when I save and log in again on the same screen, then my values are still there.',
    'Given the server cannot be reached, when I save, then I see a message and can try again without retyping.']),
  S('US-16', 'Records Viewer', 'look up records without being able to change them', 'I can answer questions safely', ['FR-AUT-06', 'FR-AUT-07'], [
    'Given I am a Records Viewer, then no create, edit, status or booking control is offered and direct requests are refused.']),
];

export const ASSUMPTIONS = [
  { id: 'ASM-01', text: 'All rules are invented for this demonstration. They are not legal, clinical or regulatory requirements.' },
  { id: 'ASM-02', text: 'The two facilities are in Eastern Time (Riverside) and Arizona time without daylight saving (Mesa). Audit times and consent dates use Eastern Time.' },
  { id: 'ASM-03', text: 'The demonstration clock starts at Monday 14 December 2026, 09:00 Eastern Time on every reset and then runs normally, so the data never looks out of date.' },
  { id: 'ASM-04', text: 'The same payer and member identifier may appear on two different patients, because family members can share a policy.' },
  { id: 'ASM-05', text: 'A patient born today can be registered, because the fictional organisation does not exclude any age.' },
  { id: 'ASM-06', text: 'One organisation uses the system. There is no separation between tenants.' },
  { id: 'ASM-07', text: 'The application runs on one computer for demonstration. Load, performance, penetration and disaster-recovery testing are out of scope.' },
];

export const OPEN_QUESTIONS = [
  { id: 'OQ-01', text: 'Should search ignore accents, so that "Elodie" finds "Élodie"? The requirement mentions only case and spaces.', handling: 'Observed behaviour is recorded; not reported as a defect.' },
  { id: 'OQ-02', text: 'Should a Records Viewer be told that some records are hidden from a report total?', handling: 'Currently not stated on screen. Telling them would reveal that restricted records exist.' },
  { id: 'OQ-03', text: 'When a policy expires after admission, should the referral be flagged?', handling: 'Not covered in this release.' },
  { id: 'OQ-04', text: 'How long should audit entries be kept?', handling: 'No retention rule is defined; nothing is deleted except by the demonstration reset.' },
  { id: 'OQ-05', text: 'Should an Admissions Manager be allowed to edit a referral and then ask a second manager to approve it if the first manager is the only person on shift?', handling: 'RULE-02 is applied strictly.' },
  { id: 'OQ-06', text: 'What is the maximum length of address, emergency contact, policy holder and group number?', handling: 'No limit is defined. Long values were shown correctly; a limit should be agreed.' },
];

// Questions raised in the original draft pack and how the requirements now answer them.
export const RESOLVED_QUESTIONS = [
  { q: 'May a Billing User edit insurance details or only view them?', a: 'View details, change verification status only (FR-INS-05).' },
  { q: 'May an Intake Coordinator export clinical notes?', a: 'No. Clinical notes are limited to Clinicians and Admissions Managers (FR-REF-07).' },
  { q: 'May an Admissions Manager approve a referral they created themselves?', a: 'No, and not one they edited either (FR-ADM-04).' },
  { q: 'Is a date of birth of today accepted?', a: 'Yes (FR-PAT-02, ASM-05).' },
];
