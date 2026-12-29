# Test strategy

## Purpose

Show whether Wrenfield Admissions can be released for its intended use, and give each finding enough evidence that a developer can act on it without asking back.

## What is at risk

Testing effort follows risk. Risk is the likely harm if a function fails, combined with how easily it fails.

| Risk | Why it matters | Depth of testing |
|---|---|---|
| A role receives information it must not see | Harm cannot be undone, and the screen may look correct | Every surface checked, plus the data the browser receives, plus a full request matrix |
| Access continues after consent or a role ends | Old sessions and saved reports are easily forgotten | State-transition tests with sessions that are already open |
| Double booking, wrong date | A person arrives and there is no room | Boundary tests around overlaps, time zones and clock changes, simultaneous requests |
| Wrong status change | A patient is admitted without approval or cover | Full matrix of 7 states and 6 actions |
| Lost or duplicated work | Staff stop trusting the system | Concurrent edits, timeouts, failed connections, double submit |
| Figures that disagree | Decisions are based on wrong numbers | Totals compared between dashboard, list, report and export |
| Layout and wording | Slows people down, rarely causes harm | Checklists at four widths, automated accessibility scan |

## Priority and severity

**Priority of a test case** says how early it runs. **Severity of a defect** says how much harm it does. **Priority of a defect** says how soon it should be fixed. The two can differ: a defect with moderate harm gets a high priority if it stops testing.

| Severity | Definition used here |
|---|---|
| Critical | Clinical information or a restricted record is disclosed, data is lost or corrupted without a workaround, or the main workflow is blocked for everyone |
| High | An important rule is broken or a main function gives a wrong result. A workaround may exist but cannot be relied on |
| Medium | A function is partly wrong or misleading, with a reasonable workaround |
| Low | Cosmetic or minor inconvenience |

| Defect priority | Meaning |
|---|---|
| P1 | Before anything else. The build is not released with it |
| P2 | In the current cycle |
| P3 | In the next planned change |
| P4 | When the area is changed anyway |

| Case priority | Meaning |
|---|---|
| Critical | Access to protected information and build acceptance. Run on every candidate and every final build |
| High | Main workflow and rules whose failure causes real harm. Run in every cycle |
| Medium | Other rules and common errors |
| Low | Rare situations and comfort |

## Techniques and where they are used

| Technique | Used when | Example |
|---|---|---|
| Equivalence partitioning | Many inputs behave alike | PAT-04, phone notations |
| Boundary value analysis | A rule has a limit | SCH-06, room overlap; INT-03, date of birth |
| Decision table | Several conditions decide one result | ADM-09, admission gate; RB-09, permissions |
| State transition | The result depends on history | ADM-12, all 42 combinations |
| Error guessing | Experience suggests a weak point | AUT-08, another user in the timeout dialog |
| Use case and end-to-end | Value comes from the whole path | E2E-01, referral with a rejection on the way |
| Exploratory charters | The question is open | [Exploratory testing](10-exploratory-testing.md) |

## Test levels in this portfolio

| Level | Purpose | Where |
|---|---|---|
| Smoke | Is the build worth testing? | SMK-01, SMK-02 |
| Functional | Does each rule hold? | Modules AUT to USR |
| Integration | Do roles and modules hand over correctly? | E2E-01, E2E-02, REG-01 |
| Regression | Did a change break something else? | Five regression sets in the workbook |
| Quality attributes | Is it usable, accessible, durable? | UX-01 to UX-17, CMP-01 to CMP-05 |
| User acceptance | Do business users accept it? | UAT-01 to UAT-03, designed but not executed |

## How tests were executed

The cases are written for a person: numbered steps, data and expected results. For this demonstration, scripts followed the same steps in a real browser and wrote down what the application showed. The workbook names the method for every result.

| Method | Meaning |
|---|---|
| Automated browser execution | A Playwright script performed the steps on the screen |
| Automated browser execution with server requests | The script used the screen and also sent requests to the server, to test rules without the screen, to prepare data or to read what is stored |
| Automated server requests | The script only sent requests, for example for a complete permission matrix |
| AI-assisted browser session | An AI assistant explored the application interactively in a browser, without a script |
| Result of member cases | The case is a set, and its result follows from its members |
| Human manual execution | A person performed the steps. **No result in this portfolio has this method** |
| Not executed | No result is claimed |

Since run R5 the execution script sets the label itself. It counts screens and requests while the case runs. The records of R1 to R4 were made before that, so they carry the label of the same case in the final run. Unless a case tests the login itself, the script logs in with a request instead of the login page.

In the workbook, "Automated browser execution with server requests" is shortened to "Automated browser and server".

**Actual results** are text and values read from the running application during execution. They are never copied from the expected results.

## Entry and exit criteria

| Point | Criteria |
|---|---|
| Start of testing | The build starts, the smoke check passes, the data is reset |
| Stop and return the build | A defect blocks more than a quarter of the cases. This happened with build 0.9.0 (WF-001) |
| Ready for user acceptance testing | All Critical and High priority system test cases executed, none failed. No open Critical or High defect. Every fix retested with its original steps and its regression set |
| Ready for release | The above, plus accepted UAT cases and written remaining risks |

## Environment and data

- Windows 11 for the runs R1 to R7, Ubuntu in GitHub Actions for the later runs. Node.js 24, server on the same machine, SQLite file.
- Chromium for all cases. Firefox and the WebKit engine for all cases except the two that print to PDF (SCH-05, REP-06), which Playwright supports in Chromium only. Installed Chrome and Edge for the main workflow.
- Browser window 1280 × 860. The browser runs in the time zone Asia/Karachi on purpose, ten hours ahead of Riverside, so that time zone errors become visible.
- Every case starts from the same data after a reset and does not depend on another case.
- Fictional data only: phone numbers from the reserved 555-01xx range, email addresses at example.com.

## Out of scope

Load and performance, penetration testing, disaster recovery, real integrations and any judgement about legal or regulatory compliance. The permission tests check functional rules. They are not a security assessment.
