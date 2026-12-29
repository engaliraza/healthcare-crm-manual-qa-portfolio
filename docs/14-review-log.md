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

## Review 2: product rules and source code

Build 1.0.0 candidate. Fifteen problems were reported. All were reproduced three times on that build, entered as WF-015 to WF-029 and corrected in 1.0.1. Two of them had been seen before: Review 1 had reported WF-017 as well, and exploratory session CH-02 had noted the gap behind WF-022 as a remaining risk on build 0.9.1. It should have been entered as a defect then. It was not, and so it reached the candidate. The most important ones:

| Finding | Defect |
|---|---|
| Booking list ends after twelve referrals. The starting data had exactly twelve, so no test noticed | WF-015 |
| A second consent keeps access open after a withdrawal | WF-016 |
| Admission with cover that has not started | WF-020 |
| Approval ignores a new clinical note | WF-022 |
| A manager can edit a referral and approve it alone | WF-025 |

The reviewer also checked that no controlled fault can become active in the normal application, and found no way.

## Review 3: international client and design

Subject: README, seven PDF reports, evidence gallery, walkthrough. Build 1.0.1.

| Finding | Correction |
|---|---|
| "Manual QA sample" next to "no person has executed the cases" is a contradiction | Titles changed. The README says who did what |
| "Exploring by hand" was wrong, the sessions were AI-assisted | Text corrected |
| "Independent review" suggests a person from outside | Everywhere "separate AI code review" |
| The lead example was a planted fault, described like a real correction | README and sample pack lead with WF-011, a genuine Critical defect. Planted faults are named as planted |
| The gallery named the covering test case as the finder of a defect | "Found by" and "covered by" are separate |
| Passed cases listed pictures of earlier failures as evidence | Pictures of the run and pictures of linked defects are separate |
| Actual results in the sample pack read like program output, and the decisive lines were cut off | One sentence per step. The build of the PDF stops if the execution record does not contain the proof |
| The strongest content of the sample pack started on page 8 | New order: summary, recommendation, defects, retest, then test cases |
| Text in pictures too small | Pictures are cut to the marked area. While checking them, one picture (WF-003) was found not to show the message that its caption names. The defect was repeated on build 0.9.0 and the picture taken again |
| The demonstration date was not explained, release conditions differed between documents, a tile was inexact | One text for all documents |
| `npm test` starts browsers that a reader may not have | Execution guide starts with the safe command |

## Review 4: spreadsheet, results and privacy

Subject: workbook, results, git history, privacy. Build 1.0.1. No privacy finding and no calculation error. Seven scripts were corrected and the complete run was repeated as R7.

| Finding | Correction |
|---|---|
| Two earlier runs were missing from the published history | Restored as replaced runs, with their failures |
| UX-04 passed although the record showed the focus outside the dialog | The focus passes through the browser itself after the last control and returns. Expected result, label and check corrected: it must return to the dialog |
| CMP-01, CMP-02 and CMP-04 recorded "Navigation hidden: false" for a correct print view | The label was the wrong way round. Corrected, and the step now has an expected result |
| INS-06 showed the status of one of two policies | Both are read |
| AUT-02 and SMK-02 sent requests that the method counter missed | Counted |
| The sample pack claimed that the complete suite ran after the retest of all defects. The order had been the other way round | R7 ran after the retest |
| The permission set missed the three cases that belong to permission defects, and REG-02 had another list | Both now contain the same 13 cases |
| The method of runs R1 to R4 was added later without saying so | Stated in the strategy and in the workbook |
| A dropdown in the defect register split its own values at a comma | Values changed |
| "Every build" and "all corrections hold" said more than was done | Text corrected |
| "39 closed" mixed genuine and planted defects | 29 genuine defects closed, ten planted faults detected |

## Findings during scripted execution

| Finding | Correction |
|---|---|
| The check of forbidden status changes (ADM-12) could not tell a wrong status from an outdated page. It was noticed because a controlled fault was detected on screen but not in the direct request | The script sends the current version and accepts only a refusal because of the status |
| UX-03 reported a missing focus mark on date fields. A picture showed that the browser draws its own mark there | False alarm. The check was corrected, no defect was entered |
| UX-11 failed on the candidate, because the script looked for the loading state too early | Script corrected. The failure stays in the record of run R4 |
| The first attempt of the final run had six failures, a later one had one (PAT-01). In all seven the script read the page before the refreshed content had arrived. A high load of the computer was probably one reason; it was not measured | The scripts now wait for outstanding answers and a stable heading. The whole run was repeated, PAT-01 once more. Both first attempts are kept: the run as a [replaced run](11-results-and-regression.md#execution-history), PAT-01 in the record of R6 |
| Typing a date key by key cleared the field, although scripted cases passed | WF-013 and a case that types key by key |
| First run in GitHub Actions: ADM-06 and UX-03 failed in Chromium on Linux. The approval filter and the focus on the heading follow a moment later than the click, and the scripts did not wait for them | The scripts wait and also check that the filter is on and that the heading has the focus. The failures are kept as [replaced runs](11-results-and-regression.md#execution-history) |
| Same run in the WebKit engine: REP-10 failed, because this test build shows date fields as plain text boxes. Typing the date in the form it accepts showed a defect of the application: every unfinished date was passed on | WF-030, corrected in 1.0.2 |
| Second run in GitHub Actions: REP-10 failed again in WebKit on Linux, where typed digits did not arrive in the date field. An experiment on the same machine showed the same for a plain date field outside the application | Not a defect of the application. The script repeats this control itself and records the case as blocked. Typed dates in Safari stay open (CMP-05) |
| Same run: UX-03 reported a missing focus mark on the date field. WebKit colours the active part of the date instead of drawing a frame | The script compares pictures of the field with and without focus. This also replaces an exception for Chromium that had been checked by eye only |
| Third run in GitHub Actions: SCH-01 read the booking form between two answers of the server | The script waits. To find such places in advance, the whole suite was run with random delays of up to 300 milliseconds in every answer (`JITTER=300`) |
| Sixth run in GitHub Actions: SCH-04 failed once in WebKit after two complete runs without a failure. After a click on Save the booking form stayed open without a message | Not repeated until it was green. The cause was found in the application: a note that arrived late pushed the button away under the mouse. Proven three times by slowing down the answer: WF-031, corrected in 1.0.3. SCH-17 now holds the mouse button down while the note loads |
| Complete WebKit suite on a fully loaded computer with random delays: AUD-03 showed an unfiltered list. AUT-06, AUT-08 and PAT-01 read a heading before the page had changed | AUD-03 led to a defect of the application: the first of two quick filter changes was lost. WF-032, corrected in 1.0.4. The other three were caused by the scripts, which now wait up to five seconds for the expected heading |
