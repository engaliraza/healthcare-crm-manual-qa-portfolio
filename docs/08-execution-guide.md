# Execution guide

For a person who wants to repeat test cases by hand. The recorded results come from scripts and AI-assisted sessions, see [Results](11-results-and-regression.md#execution-method).

## 1. Start with clean data

```
npm install
npm start
```

Open http://localhost:4310. The first start builds the screens and creates the starting data.

To restore the starting data, log in as **rowan.tilbury** and choose Users > Reset demonstration data. Or stop the server and run `npm run seed`. The clock then shows Monday 14 December 2026, 09:00 Eastern Time.

## 2. Accounts

All accounts use the demonstration password `Wrenfield-Demo-1`. It is published on purpose and protects nothing.

| Username | Role |
|---|---|
| imogen.fairweather, caspian.reedley | Intake Coordinator |
| marguerite.ashdown, tobias.wexcombe | Admissions Manager |
| linnea.marsh | Clinician |
| osric.penhallow | Billing User |
| petra.vale | Records Viewer |
| rowan.tilbury | System Administrator |
| dorian.kettle | Intake Coordinator, inactive |

For cases with two users, use two different browsers, or one normal and one private window.

## 3. "Send a request directly"

Some cases ask what the server does when the screen is bypassed. You need no extra tool:

1. Log in with the role named in the case.
2. Open the developer tools of the browser (F12) and choose the tab **Console**.
3. Enter a request. The session of the logged-in user is used automatically.

```js
// Example for ADM-02: an Intake Coordinator tries to approve REF-1027
await fetch('/api/referrals/REF-1027/actions/approve', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Wrenfield': '1' },
  body: JSON.stringify({})
}).then(async (r) => [r.status, await r.json()])
```

The expected answer is status 403 with the text "You do not have access to this action."

To find the request behind a button, perform the action once with a permitted role and read it in the tab **Network**.

| Purpose | Method and address | Fields |
|---|---|---|
| Decide, resubmit, withdraw, admit, discharge | POST `/api/referrals/REF-…/actions/approve`, `reject`, `resubmit`, `withdraw`, `admit`, `discharge` | `reason`, `version` (value `action_key` of the referral) |
| Read or edit a referral | GET or PUT `/api/referrals/REF-…` | as shown in the answer to GET |
| Create a referral | POST `/api/referrals` | `patient_mrn`, `source_type`, `provider_id`, `programme`, `facility_id`, `received_date`, `reason` |
| Book | POST `/api/appointments` | `referral`, `room_id` (1 to 5), `date`, `time`, `duration` |
| Add a policy | POST `/api/patients/WF-…/policies` | `payer`, `member_id`, `holder`, `start_date` |
| Change a verification status | POST `/api/policies/…/status` | `status`, `version` |
| Read the data of a page | GET `/api/patients/WF-…`, `/api/referrals/REF-…` | none |

Answers: 200 or 201 accepted, 401 not logged in, 403 not permitted, 404 not available, 409 refused by a rule, 422 invalid value.

## 4. Special test servers

A few cases need another limit or another clock. Start a second server in a second window. It has its own data file.

| Cases | PowerShell |
|---|---|
| AUT-06, 07, 08, UX-15, UX-16, REP-11: timeout after 20 seconds | `$env:PORT=4320; $env:DEMO_DB='data/timeout.db'; $env:SESSION_IDLE_SECONDS=20; npm start` |
| AUT-03, last step: lock of 20 seconds | `$env:PORT=4321; $env:DEMO_DB='data/lock.db'; $env:LOCKOUT_SECONDS=20; npm start` |
| SCH-10: clock before the change to winter time | `$env:PORT=4322; $env:DEMO_DB='data/autumn.db'; $env:DEMO_ANCHOR='2026-10-20T13:00:00.000Z'; npm start` |
| UX-17: clock one minute before midnight | `$env:PORT=4323; $env:DEMO_DB='data/midnight.db'; $env:DEMO_ANCHOR='2026-12-15T04:59:00.000Z'; npm start` |

On macOS and Linux write `PORT=4320 DEMO_DB=data/timeout.db SESSION_IDLE_SECONDS=20 npm start`.

## 5. See a defect and its correction

1. `npm run start:faulty` starts the copy with the ten faults that were built in on purpose at http://localhost:4311. A red banner is shown on every screen. With `npm run start:faulty -- CF-01` only one fault is active.
2. Log in as **osric.penhallow** (Billing User) and open REF-1014. No clinical notes are shown.
3. Open Referrals, choose **Export CSV** and search the file for `NOTE-MARKER-7731`. It is there: defect CTL-01.
4. Repeat steps 2 and 3 on the normal application at port 4310. The column and the text are gone.

The switch CF-01 turns on the fault that is documented as defect CTL-01, CF-02 the fault of CTL-02, and so on.

| Switch | Test case that detects the fault |
|---|---|
| CF-01 clinical notes in the billing export | RB-03 |
| CF-02 space in the member identifier | INS-05 |
| CF-03 overlapping bookings | SCH-06 |
| CF-04 wrong date in the appointment report | SCH-05 |
| CF-05 missing check of the contact phone | PAT-02 |
| CF-06 wrong dashboard figure | DSH-01 |
| CF-07 last day missing in the report | INS-03 |
| CF-08 old role in an open session | RB-05 |
| CF-09 approval of a rejected referral | ADM-12 |
| CF-10 saved report ignores a withdrawn consent | CON-02 |

## 6. Repeat the scripted execution

```
npx playwright install chromium
npm test -- --project chromium                    all cases with a script, except the browser cases
npm test -- --project chromium --grep "RB-03"     one case
node qa/automation/execute.mjs dry-1 --only RB-03,INS-05
```

For the browser cases CMP-01 to CMP-04 run `npx playwright install` first and then `npm test` without a project. Chrome and Edge must be installed on the computer.

The whole suite in another engine (PowerShell):

```
npx playwright install firefox webkit
$env:ENGINE='firefox'; npm test -- --project firefox-suite
$env:ENGINE='webkit'; npm test -- --project webkit-suite
```

`npm run test:faults` checks that the ten planted faults are detected. GitHub Actions runs all of this after every change, see [the latest runs](https://github.com/engaliraza/healthcare-crm-manual-qa-portfolio/actions/workflows/ci.yml).

In WebKit on Windows the Tab key skips links, as in Safari with its normal settings, so UX-03 stops there. On Linux it does not. `execute.mjs` runs four parts at the same time and prints a summary. A run whose name starts with `dry` does not change the published results.

## 7. Record your own result

Use the workbook, sheet **Test Cases**: change the columns *Execution status*, *Execution method* (choose "Human manual execution"), *Execution date* and *Actual results*. The dashboard follows. Write what you saw, not what you expected to see.
