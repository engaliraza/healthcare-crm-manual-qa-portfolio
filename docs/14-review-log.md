# Review log

The reviews were carried out by AI reviewers. Each worked in a separate context, had not written the material and could only read it. They are not a replacement for a review by people. What a reviewer reported was checked before it was accepted. Findings about the application were reproduced on the unchanged build first.

## Review 1: test design and QA management

Subject: requirements, 147 test cases, strategy, defect register, execution scripts. Build 1.0.0 candidate.

| Finding | Correction |
|---|---|
| RB-09 compared permitted requests, but not the content of answers. Clinician and Records Viewer received the insurance status | Defect WF-017, new case RB-11 |
| CON-01 accepted any lower total | Exact totals (29 and 28), lists checked on screen, schedule included |
| AUD-03 searched only for last names | Edits a patient and a policy first, then searches for names, phones, addresses and identifiers |
| UX-03 did not compare the focus order, UX-02 completed one form only | Both added |
| SCH-05 promised a print check that did not exist | Printed PDF is read and checked |
| CMP cases counted rows of another request, not of the downloaded file | The downloaded file is read |
| SMK-02, REG-02, AUT-01, INS-02 claimed more than was checked | Checks added or claims removed |
| One method label for screen and server requests | Three labels, set by the scripts while a case runs |
| Three different numbers for the effect of WF-001 | Counted from the record: 42 of 135 |
| Requirements counted as verified although a linked case had no result | New state "Partly verified" |
| Links between requirements and cases that did not check them | Six links removed or replaced |
| REG-03 told the story of a correction that never happened in the normal build | Title and text changed |
| WF-011 met the definition of Critical but was rated High | Raised to Critical |
| Defect and case priorities were not defined, release criteria mixed system test and acceptance | Definitions added, two separate milestones |
| Limits that were tested but not written as requirements | Requirements and data dictionary extended |
| Boundary cases that missed the boundary (DSH-03, SCH-08), wrong technique labels | Corrected |
| "Send directly" without instructions | [Execution guide](08-execution-guide.md) written |

## Review 2: product owner and technical interviewer

Subject: product rules and source code. Build 1.0.0 candidate. Fifteen problems were reported. All were reproduced three times on that build, entered as WF-015 to WF-029 and corrected in 1.0.1. The most important ones:

| Finding | Defect |
|---|---|
| Booking list ends after twelve referrals. The starting data had exactly twelve, so no test noticed | WF-015 |
| A second consent keeps access open after a withdrawal | WF-016 |
| Admission with cover that has not started | WF-020 |
| Approval ignores a new clinical note | WF-022 |
| A manager can edit a referral and approve it alone | WF-025 |

The reviewer also checked that no controlled fault can become active in the normal application, and found no way.

## Findings of the author during execution

| Finding | Correction |
|---|---|
| The check of forbidden status changes (ADM-12) could not tell a wrong status from an outdated page. It was noticed because a controlled fault was detected on screen but not in the direct request | The script sends the current version and accepts only a refusal because of the status |
| UX-03 reported a missing focus mark on date fields. A picture showed that the browser draws its own mark there | False alarm. The check was corrected, no defect was entered |
| UX-11 failed on the candidate, because the script looked for the loading state too early | Script corrected. The failure stays in the record of run R4 |
| The first attempt of the final run had six failures, a later one had one (PAT-01). In all seven the script read the page before the refreshed content had arrived, while other programs used the computer fully | The scripts now wait for outstanding answers and a stable heading. The whole run was repeated, PAT-01 once more. Its first attempt is kept in the record |
| Typing a date by hand cleared the field, although scripted cases passed | WF-013 and a case that types key by key |

