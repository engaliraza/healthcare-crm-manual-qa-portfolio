# Product overview

**Wrenfield Admissions** is a fictional admissions CRM for a fictional organisation, *Wrenfield Recovery & Wellness*. It was created only as a system under test for this portfolio. No real organisation, patient, provider or payer is involved, and nothing here is a statement about healthcare regulation.

## What the product does

Wrenfield Admissions follows one person from the first referral to discharge:

1. An **Intake Coordinator** records a referral from an outside provider or an internal department.
2. An **Admissions Manager** who did not create the referral approves or rejects it.
3. Intake books a room at one of two facilities, in two different time zones.
4. A **Billing User** verifies the insurance, without ever seeing clinical information.
5. The Admissions Manager admits the patient when the booking date has arrived and cover is verified, and later discharges the patient.

A **Clinician** adds clinical notes, a **Records Viewer** can look but not change, and a **System Administrator** manages accounts without access to patients.

## Why this domain is a good test subject

| Workflow | What goes wrong in practice | Where the portfolio tests it |
|---|---|---|
| Role-restricted information | The screen hides a field, but an export, a print or the raw data still contains it | RB-03, RB-07, REP-03 |
| Hand-offs between roles | Work stops because the next person never sees it | E2E-01, E2E-02, DSH-05 |
| Bookings in two time zones | A late-evening arrival moves to the next day in a report | SCH-05, SCH-09, SCH-10 |
| Two people, one record | The second save silently overwrites the first | PAT-09, ADM-03, SCH-03 |
| Consent that ends | Access continues in an open session or a saved report | CON-02, CON-04 |
| Data identity | A space at the end of an identifier creates a second record | INS-05, INT-04 |

## Scope of this release

| Area | Included | Not included |
|---|---|---|
| Accounts | Login, lock after failed attempts, idle timeout, role changes | Password change, self-registration, single sign-on |
| Patients | Create, edit, search, duplicate warning, history | Merge of duplicates, deletion |
| Referrals | Create, edit, decide, resubmit, withdraw, document register, clinical notes | File upload (the screen says so) |
| Scheduling | Book, reschedule, cancel, conflicts, two time zones | Recurring appointments, reminders |
| Insurance | Policies, verification status | Real eligibility checks, claims, payments |
| Consent | Grant, expiry, withdrawal, restricted records | Legal wording or interpretation |
| Reports | Three reports, CSV, print, saved filters | Scheduled delivery |
| Audit | Record history, audit log | Retention rules |

## Demonstration clock

After each reset the application clock starts at **Monday 14 December 2026, 09:00 Eastern Time** and then runs normally. The starting data is always the same, so every figure in this portfolio can be reproduced. The footer shows this clock.

## Words used

| Term | Meaning here |
|---|---|
| Referral | A request to admit one patient to one programme |
| Restricted record | A patient whose record supporting roles see only with an active consent |
| Policy | One insurance record of a patient |
| Facility | Riverside (Eastern Time) or Mesa (Arizona time, no daylight saving) |
| Controlled fault | A defect built on purpose into a separate copy of the application, to demonstrate detection |
| Genuine defect | A defect of the application that nobody planned, found by testing or review |
