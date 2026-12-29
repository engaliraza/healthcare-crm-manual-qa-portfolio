# Data dictionary

Storage: one local SQLite file. Dates are stored as `YYYY-MM-DD`, times as UTC. "Rule" names the requirement that defines the limits.

## Patient

| Field | Type | Required | Limits | Rule |
|---|---|---|---|---|
| Patient number | Text `WF-nnnnn` | Generated | Unique, never reused before a reset | FR-PAT-01 |
| First name, last name | Text | Yes | 1 to 60 characters: letters, spaces, hyphens, apostrophes, full stops | FR-PAT-09 |
| Date of birth | Date | Yes | Not in the future, not more than 120 years ago | FR-PAT-02 |
| Contact phone | 10 digits | Yes | Spaces, dots, hyphens, brackets and +1 are removed | FR-PAT-03 |
| Email | Text | No | Valid form if entered | FR-PAT-03 |
| Address, emergency contact | Text | No | Shown as plain text | FR-PAT-09 |
| Restricted | Yes or no | Default no | Changed by Admissions Managers only, reason 10 to 300 characters | FR-CON-01 |
| Version | Number | Generated | Increases with each change, used to detect concurrent edits | FR-PAT-08 |

## Referral

| Field | Type | Required | Limits | Rule |
|---|---|---|---|---|
| Referral number | Text `REF-nnnn` | Generated | Unique | FR-REF-01 |
| Source type | External provider, Internal department | Yes | Controls the provider list | FR-REF-03 |
| Referring provider | Reference | Yes | Active and matching the source type | FR-REF-03 |
| Assigned clinician | Reference | No | Active clinician, until admission | FR-REF-04 |
| Programme | List of 4 | Yes | One open referral per patient and programme | FR-REF-11 |
| Facility | Riverside, Mesa | Yes | | FR-REF-02 |
| Priority | Routine, Urgent | Default Routine | | |
| Funding | Insurance, Self-pay | Default Insurance | Used by the admission gate. After approval changed by Admissions Managers only, reason 10 to 300 characters | FR-ADM-07, FR-REF-05 |
| Received date | Date | Yes | Today or up to 365 days ago | FR-REF-02 |
| Reason for referral | Text | Yes | 10 to 1,000 characters, protected field | FR-REF-02, FR-REF-07 |
| Status | 7 values | Generated | Changes only along the status model | FR-REF-08 |
| Decision | User, date, time, reason | Generated | Reason 10 to 500 characters when rejecting, resubmitting or withdrawing. Cleared when resubmitted | FR-ADM-03, 06, 09 |
| Clinical note | Text | No | 10 to 4,000 characters, Clinicians only, protected | FR-REF-07 |
| Document entry | Type, title, date | No | Title 3 to 120 characters, date not in the future | FR-REF-06 |

## Appointment

| Field | Type | Required | Limits | Rule |
|---|---|---|---|---|
| Room | Reference | Yes | Belongs to one facility | FR-SCH-01 |
| Start | Facility-local date and time, stored as UTC | Yes | In the future, at most 180 days ahead, quarter hours | FR-SCH-05 |
| Duration | Minutes | Yes | 30, 60, 90 or 120 | FR-SCH-05 |
| State | Booked, Cancelled | Generated | Cancelled appointments do not block a room | FR-SCH-03 |
| Cancellation reason | Text | When cancelling | 5 to 300 characters | FR-SCH-09 |

## Insurance policy

| Field | Type | Required | Limits | Rule |
|---|---|---|---|---|
| Payer | List of 4 fictional payers | Yes | Only values of the list, also in direct requests | FR-INS-01 |
| Member identifier | Text | Yes | 6 to 15 letters and digits after trimming, stored in capitals | FR-INS-02 |
| Policy holder | Text | Yes | | FR-INS-01 |
| Group number | Text | No | | FR-INS-01 |
| Start date, end date | Date | Start only | End on or after start. The policy counts for admission only between both dates | FR-INS-06, FR-ADM-07 |
| Verification status | Pending, Verified, Not eligible, Expired | Generated | Changed by Billing Users only | FR-INS-04, FR-INS-05 |

## Consent

| Field | Type | Required | Limits | Rule |
|---|---|---|---|---|
| Roles | Billing User, Records Viewer | At least one | One active consent per role | FR-CON-04 |
| Granted on, expires on | Date | Yes | Granted not in the future, expiry on or after it | FR-CON-04 |
| Method | Signed form, Recorded call, In person | Yes | | FR-CON-04 |
| State | Active, Expired, Withdrawn | Calculated | Expires after the last day, no user action. Withdrawal needs a reason of 5 to 300 characters | FR-CON-05, 06 |

## Audit entry

Time, user, action, record type, record number, changed fields with old and new value, reason. The text of clinical notes is never stored here (FR-AUD-03).
