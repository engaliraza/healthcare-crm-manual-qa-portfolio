# Evidence gallery

The pictures were taken from the running fictional application. The two pictures of an exported file (CTL-01) are the exception: a script laid out an excerpt of the real file so that it can be read. Every person and record is invented. A red frame marks the relevant place; it was added when the picture was taken and is not part of the application.

- [Defects: before and after](#defects-before-and-after)
- [Execution of the final build](#execution-of-the-final-build)
- [Exported files](#exported-files)
- [Silent walkthrough video](walkthrough/)

## Defects: before and after

### Genuine defects, found by testing and review

**WF-001: Every successful save is followed by the warning "Leave without saving?"** · found by: first execution, 42 of 135 records stopped at the same step · covered by UX-10, INT-01, PAT-01, SCH-01

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-001_WF-001_the-patient-is-saved-and-the-warning-about-uns.png"><img src="defects/EV-001_WF-001_the-patient-is-saved-and-the-warning-about-uns.png" width="400" alt="The patient is saved and the warning about unsaved changes appears at the same time"></a><br>EV-001: The patient is saved and the warning about unsaved changes appears at the same time | <a href="defects/EV-002_WF-001_the-saved-record-opens.png"><img src="defects/EV-002_WF-001_the-saved-record-opens.png" width="400" alt="The saved record opens"></a><br>EV-002: The saved record opens |

**WF-002: After a timeout, a different user is left on the previous user's screen** · found by: first execution, AUT-08 · covered by AUT-08

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-003_WF-002_the-billing-user-lands-on-the-previous-user-s-.png"><img src="defects/EV-003_WF-002_the-billing-user-lands-on-the-previous-user-s-.png" width="400" alt="The Billing User lands on the previous user's address"></a><br>EV-003: The Billing User lands on the previous user's address | <a href="defects/EV-004_WF-002_the-billing-user-starts-on-their-own-dashboard.png"><img src="defects/EV-004_WF-002_the-billing-user-starts-on-their-own-dashboard.png" width="400" alt="The Billing User starts on their own dashboard"></a><br>EV-004: The Billing User starts on their own dashboard |

**WF-003: Old message "Nothing was saved" stays on screen after a successful save** · found by: first execution, browser cases · covered by CMP-01, CMP-02, CMP-04

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-005_WF-003_the-referral-was-saved-the-old-message-is-stil.png"><img src="defects/EV-005_WF-003_the-referral-was-saved-the-old-message-is-stil.png" width="400" alt="The referral was saved, the old message is still shown"></a><br>EV-005: The referral was saved, the old message is still shown | <a href="defects/EV-006_WF-003_after-the-corrected-save-the-referral-opens-wi.png"><img src="defects/EV-006_WF-003_after-the-corrected-save-the-referral-opens-wi.png" width="400" alt="After the corrected save, the referral opens without an old message"></a><br>EV-006: After the corrected save, the referral opens without an old message |

**WF-004: Booking form says the room is free although an appointment runs past midnight** · found by: first execution, SCH-16 · covered by SCH-16

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-007_WF-004_hint-for-admission-suite-a-on-17-december-2026.png"><img src="defects/EV-007_WF-004_hint-for-admission-suite-a-on-17-december-2026.png" width="400" alt="Hint for Admission Suite A on 17 December 2026"></a><br>EV-007: Hint for Admission Suite A on 17 December 2026 | <a href="defects/EV-008_WF-004_hint-for-admission-suite-a-on-17-december-2026.png"><img src="defects/EV-008_WF-004_hint-for-admission-suite-a-on-17-december-2026.png" width="400" alt="Hint for Admission Suite A on 17 December 2026"></a><br>EV-008: Hint for Admission Suite A on 17 December 2026 |

**WF-005: Keyboard focus is lost after choosing a patient** · found by: first execution, UX-03 · covered by UX-03

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-009_WF-005_after-choosing-the-patient-no-element-has-the-.png"><img src="defects/EV-009_WF-005_after-choosing-the-patient-no-element-has-the-.png" width="400" alt="After choosing the patient no element has the focus"></a><br>EV-009: After choosing the patient no element has the focus | <a href="defects/EV-010_WF-005_focus-is-on-change-patient.png"><img src="defects/EV-010_WF-005_focus-is-on-change-patient.png" width="400" alt="Focus is on "Change patient""></a><br>EV-010: Focus is on "Change patient" |

**WF-006: Dashboard scrolls sideways on a 320 pixel wide screen** · found by: first execution, UX-02 · covered by UX-02

| Before (0.9.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-011_WF-006_dashboard-at-320-pixels.png"><img src="defects/EV-011_WF-006_dashboard-at-320-pixels.png" width="400" alt="Dashboard at 320 pixels"></a><br>EV-011: Dashboard at 320 pixels | <a href="defects/EV-012_WF-006_dashboard-at-320-pixels.png"><img src="defects/EV-012_WF-006_dashboard-at-320-pixels.png" width="400" alt="Dashboard at 320 pixels"></a><br>EV-012: Dashboard at 320 pixels |

**WF-007: Editing a patient into a duplicate gives no warning** · found by: exploratory session CH-01 · covered by PAT-11

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-013_WF-007_two-patients-with-the-same-name-and-date-of-bi.png"><img src="defects/EV-013_WF-007_two-patients-with-the-same-name-and-date-of-bi.png" width="400" alt="Two patients with the same name and date of birth, no warning was shown"></a><br>EV-013: Two patients with the same name and date of birth, no warning was shown | <a href="defects/EV-014_WF-007_the-warning-links-to-the-existing-patient.png"><img src="defects/EV-014_WF-007_the-warning-links-to-the-existing-patient.png" width="400" alt="The warning links to the existing patient"></a><br>EV-014: The warning links to the existing patient |

**WF-008: A manager can approve details that changed after the page was opened** · found by: exploratory session CH-02 · covered by ADM-13

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-015_WF-008_approved-although-programme-and-facility-chang.png"><img src="defects/EV-015_WF-008_approved-although-programme-and-facility-chang.png" width="400" alt="Approved, although programme and facility changed after the page was opened"></a><br>EV-015: Approved, although programme and facility changed after the page was opened | <a href="defects/EV-016_WF-008_the-approval-is-refused-and-the-reason-is-give.png"><img src="defects/EV-016_WF-008_the-approval-is-refused-and-the-reason-is-give.png" width="400" alt="The approval is refused and the reason is given"></a><br>EV-016: The approval is refused and the reason is given |

**WF-009: Escape closes two dialogs at once** · found by: exploratory session CH-04 · covered by UX-13

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-017_WF-009_after-one-escape-both-dialogs-are-closed.png"><img src="defects/EV-017_WF-009_after-one-escape-both-dialogs-are-closed.png" width="400" alt="After one Escape both dialogs are closed"></a><br>EV-017: After one Escape both dialogs are closed | <a href="defects/EV-018_WF-009_after-one-escape-the-appointment-is-still-open.png"><img src="defects/EV-018_WF-009_after-one-escape-the-appointment-is-still-open.png" width="400" alt="After one Escape the appointment is still open"></a><br>EV-018: After one Escape the appointment is still open |

**WF-010: End time after a clock change has the wrong time zone abbreviation** · found by: exploratory session CH-04, prepared by SCH-09 · covered by SCH-18

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-019_WF-010_30-minutes-from-01-30-on-the-day-of-the-clock-.png"><img src="defects/EV-019_WF-010_30-minutes-from-01-30-on-the-day-of-the-clock-.png" width="400" alt="30 minutes from 01:30 on the day of the clock change"></a><br>EV-019: 30 minutes from 01:30 on the day of the clock change | <a href="defects/EV-020_WF-010_30-minutes-from-01-30-on-the-day-of-the-clock-.png"><img src="defects/EV-020_WF-010_30-minutes-from-01-30-on-the-day-of-the-clock-.png" width="400" alt="30 minutes from 01:30 on the day of the clock change"></a><br>EV-020: 30 minutes from 01:30 on the day of the clock change |

**WF-011: Records Viewer can read the reason for a cancellation** · found by: exploratory session CH-05 · covered by RB-10

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-021_WF-011_ref-1018-as-records-viewer.png"><img src="defects/EV-021_WF-011_ref-1018-as-records-viewer.png" width="400" alt="REF-1018 as Records Viewer"></a><br>EV-021: REF-1018 as Records Viewer | <a href="defects/EV-022_WF-011_ref-1018-as-records-viewer.png"><img src="defects/EV-022_WF-011_ref-1018-as-records-viewer.png" width="400" alt="REF-1018 as Records Viewer"></a><br>EV-022: REF-1018 as Records Viewer |

**WF-012: A long name makes the page scroll sideways on a phone** · found by: exploratory session CH-07 · covered by UX-14

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-023_WF-012_patient-with-a-last-name-of-60-letters-at-390-.png"><img src="defects/EV-023_WF-012_patient-with-a-last-name-of-60-letters-at-390-.png" width="400" alt="Patient with a last name of 60 letters at 390 pixels"></a><br>EV-023: Patient with a last name of 60 letters at 390 pixels | <a href="defects/EV-024_WF-012_patient-with-a-last-name-of-60-letters-at-390-.png"><img src="defects/EV-024_WF-012_patient-with-a-last-name-of-60-letters-at-390-.png" width="400" alt="Patient with a last name of 60 letters at 390 pixels"></a><br>EV-024: Patient with a last name of 60 letters at 390 pixels |

**WF-013: Report and audit dates cannot be typed with the keyboard** · found by: exploratory session CH-06 · covered by REP-10

| Before (0.9.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-025_WF-013_after-typing-12-12-2026-into-received-from.png"><img src="defects/EV-025_WF-013_after-typing-12-12-2026-into-received-from.png" width="400" alt="After typing 12 12 2026 into "Received from""></a><br>EV-025: After typing 12 12 2026 into "Received from" | <a href="defects/EV-026_WF-013_after-typing-12-12-2026-into-received-from.png"><img src="defects/EV-026_WF-013_after-typing-12-12-2026-into-received-from.png" width="400" alt="After typing 12 12 2026 into "Received from""></a><br>EV-026: After typing 12 12 2026 into "Received from" |

**WF-014: A resubmitted referral still shows the old decision** · found by: exploratory session CH-08 · covered by ADM-07

| Before (0.9.2) | After (1.0.4) |
|---|---|
| <a href="defects/EV-027_WF-014_details-of-ref-1024-after-the-resubmission.png"><img src="defects/EV-027_WF-014_details-of-ref-1024-after-the-resubmission.png" width="400" alt="Details of REF-1024 after the resubmission"></a><br>EV-027: Details of REF-1024 after the resubmission | <a href="defects/EV-028_WF-014_details-of-ref-1024-after-the-resubmission.png"><img src="defects/EV-028_WF-014_details-of-ref-1024-after-the-resubmission.png" width="400" alt="Details of REF-1024 after the resubmission"></a><br>EV-028: Details of REF-1024 after the resubmission |

**WF-015: Booking form silently leaves out referrals when more than twelve can be booked** · found by: AI code review, confirmed by reproduction · covered by SCH-19

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-029_WF-015_opened-from-ref-1026-but-the-referral-is-not-i.png"><img src="defects/EV-029_WF-015_opened-from-ref-1026-but-the-referral-is-not-i.png" width="400" alt="Opened from REF-1026, but the referral is not in the list"></a><br>EV-029: Opened from REF-1026, but the referral is not in the list | <a href="defects/EV-030_WF-015_ref-1026-is-chosen.png"><img src="defects/EV-030_WF-015_ref-1026-is-chosen.png" width="400" alt="REF-1026 is chosen"></a><br>EV-030: REF-1026 is chosen |

**WF-016: A second consent keeps access open after the first one is withdrawn** · found by: AI code review, confirmed by reproduction · covered by CON-09

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-031_WF-016_the-billing-user-still-sees-the-record-after-t.png"><img src="defects/EV-031_WF-016_the-billing-user-still-sees-the-record-after-t.png" width="400" alt="The Billing User still sees the record after the withdrawal"></a><br>EV-031: The Billing User still sees the record after the withdrawal | <a href="defects/EV-032_WF-016_the-withdrawal-ends-the-access-of-the-billing-.png"><img src="defects/EV-032_WF-016_the-withdrawal-ends-the-access-of-the-billing-.png" width="400" alt="The withdrawal ends the access of the Billing User"></a><br>EV-032: The withdrawal ends the access of the Billing User |

**WF-017: Clinician and Records Viewer see the insurance status, although the permission matrix does not allow it** · found by: AI code review, confirmed by reproduction · covered by RB-11

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-033_WF-017_ref-1014-as-records-viewer-with-the-insurance-.png"><img src="defects/EV-033_WF-017_ref-1014-as-records-viewer-with-the-insurance-.png" width="400" alt="REF-1014 as Records Viewer with the insurance status"></a><br>EV-033: REF-1014 as Records Viewer with the insurance status | <a href="defects/EV-034_WF-017_ref-1014-as-records-viewer-without-the-insuran.png"><img src="defects/EV-034_WF-017_ref-1014-as-records-viewer-without-the-insuran.png" width="400" alt="REF-1014 as Records Viewer without the insurance status"></a><br>EV-034: REF-1014 as Records Viewer without the insurance status |

**WF-018: The refusal of an admission recommends a step that does not exist** · found by: AI code review, confirmed by reproduction · covered by ADM-14

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-035_WF-018_the-message-recommends-self-pay-but-there-is-n.png"><img src="defects/EV-035_WF-018_the-message-recommends-self-pay-but-there-is-n.png" width="400" alt="The message recommends self-pay, but there is no way to change it"></a><br>EV-035: The message recommends self-pay, but there is no way to change it | <a href="defects/EV-036_WF-018_the-funding-was-changed-to-self-pay-with-a-rea.png"><img src="defects/EV-036_WF-018_the-funding-was-changed-to-self-pay-with-a-rea.png" width="400" alt="The funding was changed to self-pay with a reason"></a><br>EV-036: The funding was changed to self-pay with a reason |

**WF-019: A second booking blocks the room permanently after the patient was admitted** · found by: AI code review, confirmed by reproduction · covered by SCH-20

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-037_WF-019_no-control-to-release-the-future-booking.png"><img src="defects/EV-037_WF-019_no-control-to-release-the-future-booking.png" width="400" alt="No control to release the future booking"></a><br>EV-037: No control to release the future booking | <a href="defects/EV-038_WF-019_the-future-booking-can-be-cancelled-after-admi.png"><img src="defects/EV-038_WF-019_the-future-booking-can-be-cancelled-after-admi.png" width="400" alt="The future booking can be cancelled after admission"></a><br>EV-038: The future booking can be cancelled after admission |

**WF-020: A patient is admitted with cover that has not started** · found by: AI code review, confirmed by reproduction · covered by ADM-09

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-039_WF-020_admitted-although-the-cover-starts-on-1-june-2.png"><img src="defects/EV-039_WF-020_admitted-although-the-cover-starts-on-1-june-2.png" width="400" alt="Admitted, although the cover starts on 1 June 2027"></a><br>EV-039: Admitted, although the cover starts on 1 June 2027 | <a href="defects/EV-040_WF-020_the-admission-is-refused.png"><img src="defects/EV-040_WF-020_the-admission-is-refused.png" width="400" alt="The admission is refused"></a><br>EV-040: The admission is refused |

**WF-021: Typed values disappear if a colleague saves the record during a timeout** · found by: AI code review, confirmed by reproduction · covered by UX-15

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-041_WF-021_the-typed-address-is-gone-after-the-login.png"><img src="defects/EV-041_WF-021_the-typed-address-is-gone-after-the-login.png" width="400" alt="The typed address is gone after the login"></a><br>EV-041: The typed address is gone after the login | <a href="defects/EV-042_WF-021_the-typed-address-is-kept.png"><img src="defects/EV-042_WF-021_the-typed-address-is-kept.png" width="400" alt="The typed address is kept"></a><br>EV-042: The typed address is kept |

**WF-022: An approval ignores a clinical note that was added after the page was opened** · found by: AI code review, confirmed by reproduction · covered by ADM-13

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-043_WF-022_approved-although-a-note-against-it-was-added-.png"><img src="defects/EV-043_WF-022_approved-although-a-note-against-it-was-added-.png" width="400" alt="Approved, although a note against it was added before"></a><br>EV-043: Approved, although a note against it was added before | <a href="defects/EV-044_WF-022_the-approval-is-refused-because-of-the-new-not.png"><img src="defects/EV-044_WF-022_the-approval-is-refused-because-of-the-new-not.png" width="400" alt="The approval is refused because of the new note"></a><br>EV-044: The approval is refused because of the new note |

**WF-023: Log out discards unsaved work without a question** · found by: AI code review, confirmed by reproduction · covered by UX-16

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-045_WF-023_the-login-page-appears-at-once-the-typed-name-.png"><img src="defects/EV-045_WF-023_the-login-page-appears-at-once-the-typed-name-.png" width="400" alt="The login page appears at once, the typed name is lost"></a><br>EV-045: The login page appears at once, the typed name is lost | <a href="defects/EV-046_WF-023_the-application-asks-before-it-discards-the-en.png"><img src="defects/EV-046_WF-023_the-application-asks-before-it-discards-the-en.png" width="400" alt="The application asks before it discards the entry"></a><br>EV-046: The application asks before it discards the entry |

**WF-024: After midnight, new referrals get the date of the day before** · found by: AI code review, confirmed by reproduction · covered by UX-17

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-047_WF-024_received-date-proposed-after-midnight-on-15-de.png"><img src="defects/EV-047_WF-024_received-date-proposed-after-midnight-on-15-de.png" width="400" alt="Received date proposed after midnight on 15 December 2026"></a><br>EV-047: Received date proposed after midnight on 15 December 2026 | <a href="defects/EV-048_WF-024_received-date-proposed-after-midnight-on-15-de.png"><img src="defects/EV-048_WF-024_received-date-proposed-after-midnight-on-15-de.png" width="400" alt="Received date proposed after midnight on 15 December 2026"></a><br>EV-048: Received date proposed after midnight on 15 December 2026 |

**WF-025: A manager can rewrite a referral and then approve it alone** · found by: AI code review, confirmed by reproduction · covered by ADM-05

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-049_WF-025_edited-and-approved-by-the-same-person.png"><img src="defects/EV-049_WF-025_edited-and-approved-by-the-same-person.png" width="400" alt="Edited and approved by the same person"></a><br>EV-049: Edited and approved by the same person | <a href="defects/EV-050_WF-025_after-the-edit-another-manager-must-decide.png"><img src="defects/EV-050_WF-025_after-the-edit-another-manager-must-decide.png" width="400" alt="After the edit another manager must decide"></a><br>EV-050: After the edit another manager must decide |

**WF-026: Log out looks successful although the server was not reached** · found by: AI code review, confirmed by reproduction · covered by UX-16

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-051_WF-026_the-login-page-appears-although-the-session-wa.png"><img src="defects/EV-051_WF-026_the-login-page-appears-although-the-session-wa.png" width="400" alt="The login page appears although the session was not ended"></a><br>EV-051: The login page appears although the session was not ended | <a href="defects/EV-052_WF-026_the-user-is-told-that-the-log-out-failed.png"><img src="defects/EV-052_WF-026_the-user-is-told-that-the-log-out-failed.png" width="400" alt="The user is told that the log out failed"></a><br>EV-052: The user is told that the log out failed |

**WF-027: Export after a timeout fails without the login dialog** · found by: AI code review, confirmed by reproduction · covered by REP-11

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-053_WF-027_after-the-timeout-nothing-visible-happens.png"><img src="defects/EV-053_WF-027_after-the-timeout-nothing-visible-happens.png" width="400" alt="After the timeout nothing visible happens"></a><br>EV-053: After the timeout nothing visible happens | <a href="defects/EV-054_WF-027_the-login-dialog-appears.png"><img src="defects/EV-054_WF-027_the-login-dialog-appears.png" width="400" alt="The login dialog appears"></a><br>EV-054: The login dialog appears |

**WF-028: The server accepts unknown payers and source types in direct requests** · found by: AI code review, confirmed by reproduction · covered by INS-05, INT-07

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-055_WF-028_two-policies-with-the-same-identifier-after-a-.png"><img src="defects/EV-055_WF-028_two-policies-with-the-same-identifier-after-a-.png" width="400" alt="Two policies with the same identifier after a direct request"></a><br>EV-055: Two policies with the same identifier after a direct request | <a href="defects/EV-056_WF-028_the-direct-request-was-refused-one-policy-exis.png"><img src="defects/EV-056_WF-028_the-direct-request-was-refused-one-policy-exis.png" width="400" alt="The direct request was refused, one policy exists"></a><br>EV-056: The direct request was refused, one policy exists |

**WF-029: A corrected policy still names the person who checked the old version** · found by: AI code review, confirmed by reproduction · covered by INS-07

| Before (1.0.0) | After (1.0.4) |
|---|---|
| <a href="defects/EV-057_WF-029_policy-after-the-correction-of-the-member-iden.png"><img src="defects/EV-057_WF-029_policy-after-the-correction-of-the-member-iden.png" width="400" alt="Policy after the correction of the member identifier"></a><br>EV-057: Policy after the correction of the member identifier | <a href="defects/EV-058_WF-029_policy-after-the-correction-of-the-member-iden.png"><img src="defects/EV-058_WF-029_policy-after-the-correction-of-the-member-iden.png" width="400" alt="Policy after the correction of the member identifier"></a><br>EV-058: Policy after the correction of the member identifier |

**WF-030: Report shows an error while a date is typed in a browser without a calendar field** · found by: preparation of REP-10 for the WebKit engine in GitHub Actions · covered by REP-10

| Before (1.0.1) | After (1.0.4) |
|---|---|
| <a href="defects/EV-059_WF-030_the-report-while-the-date-is-being-typed.png"><img src="defects/EV-059_WF-030_the-report-while-the-date-is-being-typed.png" width="400" alt="The report while the date is being typed"></a><br>EV-059: The report while the date is being typed | <a href="defects/EV-060_WF-030_the-report-while-the-date-is-being-typed.png"><img src="defects/EV-060_WF-030_the-report-while-the-date-is-being-typed.png" width="400" alt="The report while the date is being typed"></a><br>EV-060: The report while the date is being typed |

**WF-031: Save button of the booking form moves away while the note about the room is loading** · found by: sixth run in GitHub Actions, SCH-04 in the WebKit engine · covered by SCH-17

| Before (1.0.2) | After (1.0.4) |
|---|---|
| <a href="defects/EV-061_WF-031_after-the-click-on-save-the-form-is-still-open.png"><img src="defects/EV-061_WF-031_after-the-click-on-save-the-form-is-still-open.png" width="400" alt="After the click on Save the form is still open, without any message"></a><br>EV-061: After the click on Save the form is still open, without any message | <a href="defects/EV-062_WF-031_the-click-arrives-and-the-appointment-is-booke.png"><img src="defects/EV-062_WF-031_the-click-arrives-and-the-appointment-is-booke.png" width="400" alt="The click arrives and the appointment is booked"></a><br>EV-062: The click arrives and the appointment is booked |

**WF-032: A filter is lost when two filters are changed directly after each other** · found by: webKit suite with delayed answers on a fully loaded computer, AUD-03 · covered by REP-01

| Before (1.0.3) | After (1.0.4) |
|---|---|
| <a href="defects/EV-063_WF-032_status-and-facility-were-changed-directly-afte.png"><img src="defects/EV-063_WF-032_status-and-facility-were-changed-directly-afte.png" width="400" alt="Status and facility were changed directly after each other"></a><br>EV-063: Status and facility were changed directly after each other | <a href="defects/EV-064_WF-032_status-and-facility-were-changed-directly-afte.png"><img src="defects/EV-064_WF-032_status-and-facility-were-changed-directly-afte.png" width="400" alt="Status and facility were changed directly after each other"></a><br>EV-064: Status and facility were changed directly after each other |

### Controlled defects, built into the separate faulty build

**CTL-01: Referral export shows clinical notes to a Billing User** · found by: test case RB-03 on the faulty build · covered by RB-03

| Before (1.0.4 faulty (CF-01)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-065_CTL-01_ref-1014-as-billing-user-the-screen-shows-no-c.png"><img src="defects/EV-065_CTL-01_ref-1014-as-billing-user-the-screen-shows-no-c.png" width="400" alt="REF-1014 as Billing User: the screen shows no clinical notes"></a><br>EV-065: REF-1014 as Billing User: the screen shows no clinical notes | <a href="defects/EV-067_CTL-01_ref-1014-as-billing-user-the-screen-shows-no-c.png"><img src="defects/EV-067_CTL-01_ref-1014-as-billing-user-the-screen-shows-no-c.png" width="400" alt="REF-1014 as Billing User: the screen shows no clinical notes"></a><br>EV-067: REF-1014 as Billing User: the screen shows no clinical notes |
| <a href="defects/EV-066_CTL-01_excerpt-of-the-exported-file-laid-out-by-the-s.png"><img src="defects/EV-066_CTL-01_excerpt-of-the-exported-file-laid-out-by-the-s.png" width="400" alt="Excerpt of the exported file, laid out by the script: it contains the clinical notes"></a><br>EV-066: Excerpt of the exported file, laid out by the script: it contains the clinical notes | <a href="defects/EV-068_CTL-01_excerpt-of-the-exported-file-laid-out-by-the-s.png"><img src="defects/EV-068_CTL-01_excerpt-of-the-exported-file-laid-out-by-the-s.png" width="400" alt="Excerpt of the exported file, laid out by the script: no clinical notes column"></a><br>EV-068: Excerpt of the exported file, laid out by the script: no clinical notes column |

**CTL-02: A space after the member identifier creates a second policy** · found by: test case INS-05 on the faulty build · covered by INS-05

| Before (1.0.4 faulty (CF-02)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-069_CTL-02_two-policies-that-look-identical-one-verified-.png"><img src="defects/EV-069_CTL-02_two-policies-that-look-identical-one-verified-.png" width="400" alt="Two policies that look identical, one Verified and one Pending"></a><br>EV-069: Two policies that look identical, one Verified and one Pending | <a href="defects/EV-070_CTL-02_the-entry-with-a-trailing-space-is-refused.png"><img src="defects/EV-070_CTL-02_the-entry-with-a-trailing-space-is-refused.png" width="400" alt="The entry with a trailing space is refused"></a><br>EV-070: The entry with a trailing space is refused |

**CTL-03: Overlapping bookings are accepted for one room** · found by: test case SCH-06 on the faulty build · covered by SCH-06

| Before (1.0.4 faulty (CF-03)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-071_CTL-03_admission-suite-b-is-booked-twice-between-11-3.png"><img src="defects/EV-071_CTL-03_admission-suite-b-is-booked-twice-between-11-3.png" width="400" alt="Admission Suite B is booked twice between 11:30 and 12:00"></a><br>EV-071: Admission Suite B is booked twice between 11:30 and 12:00 | <a href="defects/EV-072_CTL-03_the-overlapping-booking-is-refused.png"><img src="defects/EV-072_CTL-03_the-overlapping-booking-is-refused.png" width="400" alt="The overlapping booking is refused"></a><br>EV-072: The overlapping booking is refused |

**CTL-04: Appointment report shows a late appointment on the next day** · found by: test case SCH-05 on the faulty build · covered by SCH-05

| Before (1.0.4 faulty (CF-04)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-073_CTL-04_appointment-report-for-16-december-2026.png"><img src="defects/EV-073_CTL-04_appointment-report-for-16-december-2026.png" width="400" alt="Appointment report for 16 December 2026"></a><br>EV-073: Appointment report for 16 December 2026 | <a href="defects/EV-074_CTL-04_appointment-report-for-16-december-2026.png"><img src="defects/EV-074_CTL-04_appointment-report-for-16-december-2026.png" width="400" alt="Appointment report for 16 December 2026"></a><br>EV-074: Appointment report for 16 December 2026 |

**CTL-05: A patient can be created without a contact phone** · found by: test case PAT-02 on the faulty build · covered by PAT-02

| Before (1.0.4 faulty (CF-05)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-075_CTL-05_the-patient-was-created-without-a-contact-phon.png"><img src="defects/EV-075_CTL-05_the-patient-was-created-without-a-contact-phon.png" width="400" alt="The patient was created without a contact phone"></a><br>EV-075: The patient was created without a contact phone | <a href="defects/EV-076_CTL-05_the-missing-phone-number-is-reported.png"><img src="defects/EV-076_CTL-05_the-missing-phone-number-is-reported.png" width="400" alt="The missing phone number is reported"></a><br>EV-076: The missing phone number is reported |

**CTL-06: Dashboard counts rejected referrals as pending** · found by: test case DSH-01 on the faulty build · covered by DSH-01

| Before (1.0.4 faulty (CF-06)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-077_CTL-06_figure-and-chart-on-the-dashboard.png"><img src="defects/EV-077_CTL-06_figure-and-chart-on-the-dashboard.png" width="400" alt="Figure and chart on the dashboard"></a><br>EV-077: Figure and chart on the dashboard | <a href="defects/EV-078_CTL-06_figure-and-chart-on-the-dashboard.png"><img src="defects/EV-078_CTL-06_figure-and-chart-on-the-dashboard.png" width="400" alt="Figure and chart on the dashboard"></a><br>EV-078: Figure and chart on the dashboard |

**CTL-07: Referral report leaves out the last day of the range** · found by: test case INS-03 on the faulty build · covered by INS-03

| Before (1.0.4 faulty (CF-07)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-079_CTL-07_report-for-3-to-5-december-2026.png"><img src="defects/EV-079_CTL-07_report-for-3-to-5-december-2026.png" width="400" alt="Report for 3 to 5 December 2026"></a><br>EV-079: Report for 3 to 5 December 2026 | <a href="defects/EV-080_CTL-07_report-for-3-to-5-december-2026.png"><img src="defects/EV-080_CTL-07_report-for-3-to-5-december-2026.png" width="400" alt="Report for 3 to 5 December 2026"></a><br>EV-080: Report for 3 to 5 December 2026 |

**CTL-08: A changed role has no effect on open sessions** · found by: test case RB-05 on the faulty build · covered by RB-05

| Before (1.0.4 faulty (CF-08)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-081_CTL-08_approved-by-a-user-who-is-a-billing-user-by-no.png"><img src="defects/EV-081_CTL-08_approved-by-a-user-who-is-a-billing-user-by-no.png" width="400" alt="Approved by a user who is a Billing User by now"></a><br>EV-081: Approved by a user who is a Billing User by now | <a href="defects/EV-082_CTL-08_the-approval-is-refused-and-the-role-on-the-le.png"><img src="defects/EV-082_CTL-08_the-approval-is-refused-and-the-role-on-the-le.png" width="400" alt="The approval is refused and the role on the left has changed"></a><br>EV-082: The approval is refused and the role on the left has changed |

**CTL-09: A rejected referral can be approved without being resubmitted** · found by: test case ADM-12 on the faulty build · covered by ADM-12

| Before (1.0.4 faulty (CF-09)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-083_CTL-09_actions-offered-for-a-rejected-referral.png"><img src="defects/EV-083_CTL-09_actions-offered-for-a-rejected-referral.png" width="400" alt="Actions offered for a rejected referral"></a><br>EV-083: Actions offered for a rejected referral | <a href="defects/EV-084_CTL-09_actions-offered-for-a-rejected-referral.png"><img src="defects/EV-084_CTL-09_actions-offered-for-a-rejected-referral.png" width="400" alt="Actions offered for a rejected referral"></a><br>EV-084: Actions offered for a rejected referral |

**CTL-10: A saved report still shows a patient after the consent was withdrawn** · found by: test case CON-02 on the faulty build · covered by CON-02

| Before (1.0.4 faulty (CF-10)) | After (1.0.4) |
|---|---|
| <a href="defects/EV-085_CTL-10_the-saved-report-still-lists-the-patient-after.png"><img src="defects/EV-085_CTL-10_the-saved-report-still-lists-the-patient-after.png" width="400" alt="The saved report still lists the patient after the withdrawal"></a><br>EV-085: The saved report still lists the patient after the withdrawal | <a href="defects/EV-086_CTL-10_the-saved-report-no-longer-lists-the-patient.png"><img src="defects/EV-086_CTL-10_the-saved-report-no-longer-lists-the-patient.png" width="400" alt="The saved report no longer lists the patient"></a><br>EV-086: The saved report no longer lists the patient |

## Execution of the final build

Run R10-release. The complete record of every case, including those without a picture, is in [the result file](../qa/results/R10-release.json).

| Picture | Test case |
|---|---|
| <a href="execution/EV-087_AUT-01_dashboard-after-login-as-intake-coordinator.png"><img src="execution/EV-087_AUT-01_dashboard-after-login-as-intake-coordinator.png" width="400" alt="Dashboard after login as Intake Coordinator"></a><br>EV-087: Dashboard after login as Intake Coordinator | AUT-01 Each active role can log in and starts on its own dashboard |
| <a href="execution/EV-088_AUT-02_message-after-a-wrong-password.png"><img src="execution/EV-088_AUT-02_message-after-a-wrong-password.png" width="400" alt="Message after a wrong password"></a><br>EV-088: Message after a wrong password | AUT-02 Failed login does not reveal which value was wrong |
| <a href="execution/EV-089_AUT-03_account-locked-after-five-failures.png"><img src="execution/EV-089_AUT-03_account-locked-after-five-failures.png" width="400" alt="Account locked after five failures"></a><br>EV-089: Account locked after five failures | AUT-03 Fifth consecutive failure locks the account |
| <a href="execution/EV-090_AUT-06_login-dialog-above-the-form-after-a-timeout.png"><img src="execution/EV-090_AUT-06_login-dialog-above-the-form-after-a-timeout.png" width="400" alt="Login dialog above the form after a timeout"></a><br>EV-090: Login dialog above the form after a timeout | AUT-06 Session timeout during data entry keeps the typed values |
| <a href="execution/EV-091_AUT-08_screen-after-a-different-user-logged-in.png"><img src="execution/EV-091_AUT-08_screen-after-a-different-user-logged-in.png" width="400" alt="Screen after a different user logged in"></a><br>EV-091: Screen after a different user logged in | AUT-08 A different user in the timeout dialog does not take over the open screen |
| <a href="execution/EV-092_DSH-01_dashboard-of-the-admissions-manager.png"><img src="execution/EV-092_DSH-01_dashboard-of-the-admissions-manager.png" width="400" alt="Dashboard of the Admissions Manager"></a><br>EV-092: Dashboard of the Admissions Manager | DSH-01 Every summary figure equals the list it opens |
| <a href="execution/EV-093_PAT-01_new-patient-record.png"><img src="execution/EV-093_PAT-01_new-patient-record.png" width="400" alt="New patient record"></a><br>EV-093: New patient record | PAT-01 Create a patient with valid details |
| <a href="execution/EV-094_PAT-02_save-without-a-contact-phone.png"><img src="execution/EV-094_PAT-02_save-without-a-contact-phone.png" width="400" alt="Save without a contact phone"></a><br>EV-094: Save without a contact phone | PAT-02 Each missing required field is reported and nothing is saved |
| <a href="execution/EV-095_PAT-02_validation-messages-on-the-empty-patient-form.png"><img src="execution/EV-095_PAT-02_validation-messages-on-the-empty-patient-form.png" width="400" alt="Validation messages on the empty patient form"></a><br>EV-095: Validation messages on the empty patient form | PAT-02 Each missing required field is reported and nothing is saved |
| <a href="execution/EV-096_PAT-05_history-with-old-and-new-values.png"><img src="execution/EV-096_PAT-05_history-with-old-and-new-values.png" width="400" alt="History with old and new values"></a><br>EV-096: History with old and new values | PAT-05 Editing a patient records old and new values |
| <a href="execution/EV-097_PAT-07_empty-state-of-the-patient-search.png"><img src="execution/EV-097_PAT-07_empty-state-of-the-patient-search.png" width="400" alt="Empty state of the patient search"></a><br>EV-097: Empty state of the patient search | PAT-07 Search finds patients by every supported value |
| <a href="execution/EV-098_PAT-09_conflict-message-for-the-second-user.png"><img src="execution/EV-098_PAT-09_conflict-message-for-the-second-user.png" width="400" alt="Conflict message for the second user"></a><br>EV-098: Conflict message for the second user | PAT-09 Two users edit the same patient |
| <a href="execution/EV-099_PAT-10_markup-shown-as-plain-text.png"><img src="execution/EV-099_PAT-10_markup-shown-as-plain-text.png" width="400" alt="Markup shown as plain text"></a><br>EV-099: Markup shown as plain text | PAT-10 Markup in text fields is shown as plain text |
| <a href="execution/EV-100_PAT-11_editing-wf-10001-into-the-name-and-date-of-bir.png"><img src="execution/EV-100_PAT-11_editing-wf-10001-into-the-name-and-date-of-bir.png" width="400" alt="Editing WF-10001 into the name and date of birth of WF-10002"></a><br>EV-100: Editing WF-10001 into the name and date of birth of WF-10002 | PAT-11 Editing a patient into a duplicate shows the same warning |
| <a href="execution/EV-101_INT-01_new-referral-with-a-new-patient-before-saving.png"><img src="execution/EV-101_INT-01_new-referral-with-a-new-patient-before-saving.png" width="400" alt="New referral with a new patient, before saving"></a><br>EV-101: New referral with a new patient, before saving | INT-01 Create a referral from an outside provider for a new patient |
| <a href="execution/EV-102_INT-01_saved-referral-pending-approval.png"><img src="execution/EV-102_INT-01_saved-referral-pending-approval.png" width="400" alt="Saved referral, pending approval"></a><br>EV-102: Saved referral, pending approval | INT-01 Create a referral from an outside provider for a new patient |
| <a href="execution/EV-103_INT-02_referral-refused-because-of-a-missing-phone-nu.png"><img src="execution/EV-103_INT-02_referral-refused-because-of-a-missing-phone-nu.png" width="400" alt="Referral refused because of a missing phone number"></a><br>EV-103: Referral refused because of a missing phone number | INT-02 Required fields block an incomplete referral |
| <a href="execution/EV-104_INT-03_date-of-birth-in-the-future.png"><img src="execution/EV-104_INT-03_date-of-birth-in-the-future.png" width="400" alt="Date of birth in the future"></a><br>EV-104: Date of birth in the future | INT-03 Date of birth boundaries |
| <a href="execution/EV-105_INT-04_duplicate-patient-warning.png"><img src="execution/EV-105_INT-04_duplicate-patient-warning.png" width="400" alt="Duplicate patient warning"></a><br>EV-105: Duplicate patient warning | INT-04 Duplicate patient warning on intake |
| <a href="execution/EV-106_INT-10_second-open-referral-for-the-same-programme-is.png"><img src="execution/EV-106_INT-10_second-open-referral-for-the-same-programme-is.png" width="400" alt="Second open referral for the same programme is refused"></a><br>EV-106: Second open referral for the same programme is refused | INT-10 One open referral per programme |
| <a href="execution/EV-107_INT-11_locked-referral-details.png"><img src="execution/EV-107_INT-11_locked-referral-details.png" width="400" alt="Locked referral details"></a><br>EV-107: Locked referral details | INT-11 Referral details can be edited until approval, then are locked |
| <a href="execution/EV-108_INT-15_clinical-note-as-clinician.png"><img src="execution/EV-108_INT-15_clinical-note-as-clinician.png" width="400" alt="Clinical note as Clinician"></a><br>EV-108: Clinical note as Clinician | INT-15 Clinical note is saved and shown only to permitted roles |
| <a href="execution/EV-109_ADM-01_approvals-queue.png"><img src="execution/EV-109_ADM-01_approvals-queue.png" width="400" alt="Approvals queue"></a><br>EV-109: Approvals queue | ADM-01 Admissions Manager approves a pending referral |
| <a href="execution/EV-110_ADM-01_approved-referral-with-approver-and-time.png"><img src="execution/EV-110_ADM-01_approved-referral-with-approver-and-time.png" width="400" alt="Approved referral with approver and time"></a><br>EV-110: Approved referral with approver and time | ADM-01 Admissions Manager approves a pending referral |
| <a href="execution/EV-111_ADM-02_ref-1027-as-intake-coordinator-no-decision-con.png"><img src="execution/EV-111_ADM-02_ref-1027-as-intake-coordinator-no-decision-con.png" width="400" alt="REF-1027 as Intake Coordinator: no decision controls"></a><br>EV-111: REF-1027 as Intake Coordinator: no decision controls | ADM-02 Intake Coordinator cannot approve a referral |
| <a href="execution/EV-112_ADM-03_second-decision-is-refused.png"><img src="execution/EV-112_ADM-03_second-decision-is-refused.png" width="400" alt="Second decision is refused"></a><br>EV-112: Second decision is refused | ADM-03 A decision is made only once |
| <a href="execution/EV-113_ADM-04_rejection-without-a-reason-is-refused.png"><img src="execution/EV-113_ADM-04_rejection-without-a-reason-is-refused.png" width="400" alt="Rejection without a reason is refused"></a><br>EV-113: Rejection without a reason is refused | ADM-04 Rejecting a referral requires a reason |
| <a href="execution/EV-114_ADM-05_own-referral-decision-not-offered.png"><img src="execution/EV-114_ADM-05_own-referral-decision-not-offered.png" width="400" alt="Own referral: decision not offered"></a><br>EV-114: Own referral: decision not offered | ADM-05 A manager cannot decide a referral they created or edited |
| <a href="execution/EV-115_ADM-07_resubmitted-referral-with-preserved-history.png"><img src="execution/EV-115_ADM-07_resubmitted-referral-with-preserved-history.png" width="400" alt="Resubmitted referral with preserved history"></a><br>EV-115: Resubmitted referral with preserved history | ADM-07 Correct and resubmit a rejected referral |
| <a href="execution/EV-116_ADM-09_admission-refused-without-a-verified-policy.png"><img src="execution/EV-116_ADM-09_admission-refused-without-a-verified-policy.png" width="400" alt="Admission refused without a verified policy"></a><br>EV-116: Admission refused without a verified policy | ADM-09 Admission is possible only with booking date and cover |
| <a href="execution/EV-117_ADM-12_actions-offered-for-a-rejected-referral.png"><img src="execution/EV-117_ADM-12_actions-offered-for-a-rejected-referral.png" width="400" alt="Actions offered for a rejected referral"></a><br>EV-117: Actions offered for a rejected referral | ADM-12 All status and action combinations follow the model |
| <a href="execution/EV-118_ADM-13_approval-of-a-referral-that-changed-in-the-mea.png"><img src="execution/EV-118_ADM-13_approval-of-a-referral-that-changed-in-the-mea.png" width="400" alt="Approval of a referral that changed in the meantime"></a><br>EV-118: Approval of a referral that changed in the meantime | ADM-13 Decision on details that changed in the meantime |
| <a href="execution/EV-119_ADM-14_funding-changed-after-approval.png"><img src="execution/EV-119_ADM-14_funding-changed-after-approval.png" width="400" alt="Funding changed after approval"></a><br>EV-119: Funding changed after approval | ADM-14 Change the funding after approval |
| <a href="execution/EV-120_SCH-01_booking-form-before-saving.png"><img src="execution/EV-120_SCH-01_booking-form-before-saving.png" width="400" alt="Booking form before saving"></a><br>EV-120: Booking form before saving | SCH-01 Book an admission appointment for an approved referral |
| <a href="execution/EV-121_SCH-01_week-view-with-the-new-appointment.png"><img src="execution/EV-121_SCH-01_week-view-with-the-new-appointment.png" width="400" alt="Week view with the new appointment"></a><br>EV-121: Week view with the new appointment | SCH-01 Book an admission appointment for an approved referral |
| <a href="execution/EV-122_SCH-02_booking-blocked-before-approval.png"><img src="execution/EV-122_SCH-02_booking-blocked-before-approval.png" width="400" alt="Booking blocked before approval"></a><br>EV-122: Booking blocked before approval | SCH-02 Booking is refused before approval |
| <a href="execution/EV-123_SCH-03_conflict-message-for-the-second-user.png"><img src="execution/EV-123_SCH-03_conflict-message-for-the-second-user.png" width="400" alt="Conflict message for the second user"></a><br>EV-123: Conflict message for the second user | SCH-03 Two users book the same slot |
| <a href="execution/EV-124_SCH-04_history-of-a-rescheduled-and-cancelled-appoint.png"><img src="execution/EV-124_SCH-04_history-of-a-rescheduled-and-cancelled-appoint.png" width="400" alt="History of a rescheduled and cancelled appointment"></a><br>EV-124: History of a rescheduled and cancelled appointment | SCH-04 Reschedule and cancel keep a history |
| <a href="execution/EV-125_SCH-05_appointment-report-for-16-december-2026.png"><img src="execution/EV-125_SCH-05_appointment-report-for-16-december-2026.png" width="400" alt="Appointment report for 16 December 2026"></a><br>EV-125: Appointment report for 16 December 2026 | SCH-05 Late-evening appointment keeps its date in every view |
| <a href="execution/EV-126_SCH-06_booking-at-11-30-in-a-room-that-is-occupied-fr.png"><img src="execution/EV-126_SCH-06_booking-at-11-30-in-a-room-that-is-occupied-fr.png" width="400" alt="Booking at 11:30 in a room that is occupied from 11:00 to 13:00"></a><br>EV-126: Booking at 11:30 in a room that is occupied from 11:00 to 13:00 | SCH-06 Room overlap boundaries |
| <a href="execution/EV-127_SCH-09_local-time-that-does-not-exist.png"><img src="execution/EV-127_SCH-09_local-time-that-does-not-exist.png" width="400" alt="Local time that does not exist"></a><br>EV-127: Local time that does not exist | SCH-09 Time that does not exist when clocks go forward |
| <a href="execution/EV-128_SCH-16_booking-hint-for-the-day-after-a-late-appointm.png"><img src="execution/EV-128_SCH-16_booking-hint-for-the-day-after-a-late-appointm.png" width="400" alt="Booking hint for the day after a late appointment"></a><br>EV-128: Booking hint for the day after a late appointment | SCH-16 An appointment across midnight blocks the next morning |
| <a href="execution/EV-129_SCH-18_appointments-on-the-day-of-the-clock-change.png"><img src="execution/EV-129_SCH-18_appointments-on-the-day-of-the-clock-change.png" width="400" alt="Appointments on the day of the clock change"></a><br>EV-129: Appointments on the day of the clock change | SCH-18 Appointment during a clock change shows both abbreviations |
| <a href="execution/EV-130_SCH-19_booking-form-opened-from-ref-1026.png"><img src="execution/EV-130_SCH-19_booking-form-opened-from-ref-1026.png" width="400" alt="Booking form opened from REF-1026"></a><br>EV-130: Booking form opened from REF-1026 | SCH-19 Booking form offers every referral, also when there are many |
| <a href="execution/EV-131_INS-02_policy-set-to-verified-by-the-billing-user.png"><img src="execution/EV-131_INS-02_policy-set-to-verified-by-the-billing-user.png" width="400" alt="Policy set to Verified by the Billing User"></a><br>EV-131: Policy set to Verified by the Billing User | INS-02 Verification status follows the allowed sequence |
| <a href="execution/EV-132_INS-03_referral-status-report-3-to-5-december-2026.png"><img src="execution/EV-132_INS-03_referral-status-report-3-to-5-december-2026.png" width="400" alt="Referral status report, 3 to 5 December 2026"></a><br>EV-132: Referral status report, 3 to 5 December 2026 | INS-03 Report totals agree with a known set of referrals |
| <a href="execution/EV-133_INS-05_result-of-adding-clm778201-with-a-trailing-spa.png"><img src="execution/EV-133_INS-05_result-of-adding-clm778201-with-a-trailing-spa.png" width="400" alt="Result of adding "CLM778201 " with a trailing space"></a><br>EV-133: Result of adding "CLM778201 " with a trailing space | INS-05 Spaces and lower-case letters do not create a duplicate policy |
| <a href="execution/EV-134_INS-05_policies-of-wf-10002-afterwards.png"><img src="execution/EV-134_INS-05_policies-of-wf-10002-afterwards.png" width="400" alt="Policies of WF-10002 afterwards"></a><br>EV-134: Policies of WF-10002 afterwards | INS-05 Spaces and lower-case letters do not create a duplicate policy |
| <a href="execution/EV-135_CON-01_restricted-record-at-its-direct-address.png"><img src="execution/EV-135_CON-01_restricted-record-at-its-direct-address.png" width="400" alt="Restricted record at its direct address"></a><br>EV-135: Restricted record at its direct address | CON-01 Restricted record without consent is hidden on every surface |
| <a href="execution/EV-136_CON-02_saved-report-after-the-withdrawal.png"><img src="execution/EV-136_CON-02_saved-report-after-the-withdrawal.png" width="400" alt="Saved report after the withdrawal"></a><br>EV-136: Saved report after the withdrawal | CON-02 Withdrawn consent removes access at once |
| <a href="execution/EV-137_CON-04_consent-on-its-last-valid-day.png"><img src="execution/EV-137_CON-04_consent-on-its-last-valid-day.png" width="400" alt="Consent on its last valid day"></a><br>EV-137: Consent on its last valid day | CON-04 Consent on its last day and the day after |
| <a href="execution/EV-138_CON-05_consent-form-validation.png"><img src="execution/EV-138_CON-05_consent-form-validation.png" width="400" alt="Consent form validation"></a><br>EV-138: Consent form validation | CON-05 Consent form validation |
| <a href="execution/EV-139_CON-07_record-marked-as-restricted.png"><img src="execution/EV-139_CON-07_record-marked-as-restricted.png" width="400" alt="Record marked as restricted"></a><br>EV-139: Record marked as restricted | CON-07 Restrict a record and remove the restriction |
| <a href="execution/EV-140_RB-01_billing-user-opens-the-schedule-address.png"><img src="execution/EV-140_RB-01_billing-user-opens-the-schedule-address.png" width="400" alt="Billing User opens the schedule address"></a><br>EV-140: Billing User opens the schedule address | RB-01 Each role sees only its own menus and screens |
| <a href="execution/EV-141_RB-02_insurance-details-as-billing-user.png"><img src="execution/EV-141_RB-02_insurance-details-as-billing-user.png" width="400" alt="Insurance details as Billing User"></a><br>EV-141: Insurance details as Billing User | RB-02 Billing User can view insurance details |
| <a href="execution/EV-142_RB-03_ref-1014-as-billing-user-no-clinical-notes-sec.png"><img src="execution/EV-142_RB-03_ref-1014-as-billing-user-no-clinical-notes-sec.png" width="400" alt="REF-1014 as Billing User: no clinical notes section"></a><br>EV-142: REF-1014 as Billing User: no clinical notes section | RB-03 Billing User receives no clinical information on any surface |
| <a href="execution/EV-143_RB-03_referral-report-as-billing-user.png"><img src="execution/EV-143_RB-03_referral-report-as-billing-user.png" width="400" alt="Referral report as Billing User"></a><br>EV-143: Referral report as Billing User | RB-03 Billing User receives no clinical information on any surface |
| <a href="execution/EV-144_RB-05_open-page-after-the-role-change.png"><img src="execution/EV-144_RB-05_open-page-after-the-role-change.png" width="400" alt="Open page after the role change"></a><br>EV-144: Open page after the role change | RB-05 A role change takes effect in open sessions |
| <a href="execution/EV-145_RB-07_ref-1024-as-records-viewer.png"><img src="execution/EV-145_RB-07_ref-1024-as-records-viewer.png" width="400" alt="REF-1024 as Records Viewer"></a><br>EV-145: REF-1024 as Records Viewer | RB-07 Decision reasons and edits stay hidden from supporting roles |
| <a href="execution/EV-146_RB-10_cancelled-appointment-as-records-viewer.png"><img src="execution/EV-146_RB-10_cancelled-appointment-as-records-viewer.png" width="400" alt="Cancelled appointment as Records Viewer"></a><br>EV-146: Cancelled appointment as Records Viewer | RB-10 Cancellation reasons are hidden from the Records Viewer |
| <a href="execution/EV-147_REP-06_print-layout-of-the-referral-report.png"><img src="execution/EV-147_REP-06_print-layout-of-the-referral-report.png" width="400" alt="Print layout of the referral report"></a><br>EV-147: Print layout of the referral report | REP-06 Printed report |
| <a href="execution/EV-148_REP-08_message-for-a-reversed-date-range.png"><img src="execution/EV-148_REP-08_message-for-a-reversed-date-range.png" width="400" alt="Message for a reversed date range"></a><br>EV-148: Message for a reversed date range | REP-08 Start date later than end date |
| <a href="execution/EV-149_REP-10_report-after-typing-a-date.png"><img src="execution/EV-149_REP-10_report-after-typing-a-date.png" width="400" alt="Report after typing a date"></a><br>EV-149: Report after typing a date | REP-10 Dates can be typed in report and audit filters |
| <a href="execution/EV-150_REP-11_export-after-a-timeout-leads-to-the-login-dial.png"><img src="execution/EV-150_REP-11_export-after-a-timeout-leads-to-the-login-dial.png" width="400" alt="Export after a timeout leads to the login dialog"></a><br>EV-150: Export after a timeout leads to the login dialog | REP-11 Export after a timeout and after deleting a saved report |
| <a href="execution/EV-151_AUD-01_audit-log-after-the-actions.png"><img src="execution/EV-151_AUD-01_audit-log-after-the-actions.png" width="400" alt="Audit log after the actions"></a><br>EV-151: Audit log after the actions | AUD-01 Relevant actions are recorded |
| <a href="execution/EV-152_UX-01_schedule-at-768-pixels.png"><img src="execution/EV-152_UX-01_schedule-at-768-pixels.png" width="400" alt="Schedule at 768 pixels"></a><br>EV-152: Schedule at 768 pixels | UX-01 Layout at four screen widths |
| <a href="execution/EV-153_UX-01_dashboard-at-390-pixels.png"><img src="execution/EV-153_UX-01_dashboard-at-390-pixels.png" width="400" alt="Dashboard at 390 pixels"></a><br>EV-153: Dashboard at 390 pixels | UX-01 Layout at four screen widths |
| <a href="execution/EV-154_UX-02_referral-at-320-pixels.png"><img src="execution/EV-154_UX-02_referral-at-320-pixels.png" width="400" alt="Referral at 320 pixels"></a><br>EV-154: Referral at 320 pixels | UX-02 Reading at 400 percent zoom |
| <a href="execution/EV-155_UX-03_visible-focus-on-save-referral.png"><img src="execution/EV-155_UX-03_visible-focus-on-save-referral.png" width="400" alt="Visible focus on Save referral"></a><br>EV-155: Visible focus on Save referral | UX-03 Create a referral with the keyboard only |
| <a href="execution/EV-156_UX-08_save-while-the-server-cannot-be-reached.png"><img src="execution/EV-156_UX-08_save-while-the-server-cannot-be-reached.png" width="400" alt="Save while the server cannot be reached"></a><br>EV-156: Save while the server cannot be reached | UX-08 Save while the server cannot be reached |
| <a href="execution/EV-157_UX-10_warning-about-unsaved-changes.png"><img src="execution/EV-157_UX-10_warning-about-unsaved-changes.png" width="400" alt="Warning about unsaved changes"></a><br>EV-157: Warning about unsaved changes | UX-10 Warning about unsaved changes |
| <a href="execution/EV-158_UX-14_long-name-at-390-pixels.png"><img src="execution/EV-158_UX-14_long-name-at-390-pixels.png" width="400" alt="Long name at 390 pixels"></a><br>EV-158: Long name at 390 pixels | UX-14 Long names on a phone |
| <a href="execution/EV-159_UX-15_typed-address-is-kept-after-timeout-and-confli.png"><img src="execution/EV-159_UX-15_typed-address-is-kept-after-timeout-and-confli.png" width="400" alt="Typed address is kept after timeout and conflict"></a><br>EV-159: Typed address is kept after timeout and conflict | UX-15 Timeout while a colleague changes the same record |
| <a href="execution/EV-160_UX-16_question-before-logging-out-with-unsaved-work.png"><img src="execution/EV-160_UX-16_question-before-logging-out-with-unsaved-work.png" width="400" alt="Question before logging out with unsaved work"></a><br>EV-160: Question before logging out with unsaved work | UX-16 Log out with unsaved work or without a connection |
| <a href="execution/EV-161_CMP-01_schedule-in-chrome.png"><img src="execution/EV-161_CMP-01_schedule-in-chrome.png" width="400" alt="Schedule in Chrome"></a><br>EV-161: Schedule in Chrome | CMP-01 Main workflow in Google Chrome |
| <a href="execution/EV-162_CMP-02_schedule-in-edge.png"><img src="execution/EV-162_CMP-02_schedule-in-edge.png" width="400" alt="Schedule in Edge"></a><br>EV-162: Schedule in Edge | CMP-02 Main workflow in Microsoft Edge |
| <a href="execution/EV-163_CMP-03_schedule-in-firefox.png"><img src="execution/EV-163_CMP-03_schedule-in-firefox.png" width="400" alt="Schedule in Firefox"></a><br>EV-163: Schedule in Firefox | CMP-03 Main workflow in Firefox |
| <a href="execution/EV-164_CMP-04_schedule-in-webkit.png"><img src="execution/EV-164_CMP-04_schedule-in-webkit.png" width="400" alt="Schedule in WebKit"></a><br>EV-164: Schedule in WebKit | CMP-04 Main workflow in the WebKit engine |
| <a href="execution/EV-165_SMK-02_banner-of-the-controlled-faulty-build.png"><img src="execution/EV-165_SMK-02_banner-of-the-controlled-faulty-build.png" width="400" alt="Banner of the controlled faulty build"></a><br>EV-165: Banner of the controlled faulty build | SMK-02 Controlled faults are absent from the normal build |
| <a href="execution/EV-166_E2E-01_complete-history-from-creation-to-discharge.png"><img src="execution/EV-166_E2E-01_complete-history-from-creation-to-discharge.png" width="400" alt="Complete history from creation to discharge"></a><br>EV-166: Complete history from creation to discharge | E2E-01 Full life of a referral with a rejection on the way |

## Exported files

| Evidence | File | Defect |
|---|---|---|
| EV-167 | [exports/CTL-01-after-referrals.csv](exports/CTL-01-after-referrals.csv) | CTL-01, exported file from the normal application |
| EV-168 | [exports/CTL-01-before-referrals.csv](exports/CTL-01-before-referrals.csv) | CTL-01, exported file with the fault |
| EV-169 | [exports/CTL-04-after-appointments.csv](exports/CTL-04-after-appointments.csv) | CTL-04, exported file from the normal application |
| EV-170 | [exports/CTL-04-before-appointments.csv](exports/CTL-04-before-appointments.csv) | CTL-04, exported file with the fault |
