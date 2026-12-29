# Healthcare CRM: QA portfolio

[![CI](https://github.com/engaliraza/healthcare-crm-manual-qa-portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/engaliraza/healthcare-crm-manual-qa-portfolio/actions/workflows/ci.yml)

Test design, execution, defect reports, retest and a release recommendation for a workflow-heavy web application. The subject is **Wrenfield Admissions**, a working admissions CRM with six roles, two facilities and two time zones.

> **Fictional demonstration.** The application and everything in it are invented and were developed with AI assistance. This is not client work and not evidence of earlier commercial healthcare CRM projects. The test cases are written step by step, as for a manual tester, but scripts and AI-assisted sessions executed them. **No person has executed them.** [Who did what](#who-did-what)

## Start here

| You want to see | Open |
|---|---|
| **The best sample, one file** | **[QA Sample Pack (PDF)](deliverables/reports/Healthcare-CRM-QA-Sample-Pack.pdf)**: three bug reports with pictures, retest, release recommendation, ten test cases |
| How a defect is reported | [Bug Reports (PDF)](deliverables/reports/Healthcare-CRM-Bug-Reports.pdf) or the [defect register](docs/09-defects.md) |
| All test cases with results | [Excel workbook](deliverables/Healthcare-CRM-QA-Portfolio.xlsx), 16 linked sheets with a live dashboard |
| A result for management | [Executive QA Report (PDF)](deliverables/reports/Healthcare-CRM-Executive-QA-Report.pdf), two pages |
| Requirement to test case to defect | [Traceability matrix](docs/13-traceability.md) |
| Tests running in public | [GitHub Actions](https://github.com/engaliraza/healthcare-crm-manual-qa-portfolio/actions/workflows/ci.yml): Chromium, Firefox, WebKit, planted faults |
| One investigation as a video | [Silent walkthrough](evidence/walkthrough/), under a minute |

## One defect in two pictures

A Records Viewer may see that an appointment was cancelled, but not why, because the reason can contain health information. The history hides it correctly. The appointment section of the same page did not. ([WF-011](docs/09-defects.md), Critical, found in an exploratory session after all scripted cases had passed)

| Before, build 0.9.1 | After, build {{build}} |
|---|---|
| ![The appointment section shows the reason: Patient was taken to hospital](evidence/{{img:WF-011:Defect:0}}) | ![The appointment section shows only the cancelled appointment](evidence/{{img:WF-011:Corrected:0}}) |

## Results on build {{build}}

| Test cases | Executed | Passed | Failed | Blocked | Not executed |
|---|---|---|---|---|---|
| {{cases}} | {{executed}} ({{execrate}}) | {{passed}} | {{failed}} | {{blocked}} | {{notexecuted}} |

- **{{requirements}} requirements**, each linked to at least one test case, {{verified}} of them fully verified ([traceability](docs/13-traceability.md)).
- **{{natural}} genuine defects.** Nobody planned them: {{byfirst}} found by the first execution, {{byexplore}} by exploratory testing, {{byreview}} by a separate AI review of the code, {{byengine}} by running the suite in other browser engines and under load. Each was reproduced before it was accepted. All are corrected and retested.
- **{{controlled}} controlled defects.** They were built into a separate faulty build on purpose, to test the test suite. It detected all of them.
- **{{runs}} runs, {{executions}} recorded executions.** The first run on the untouched build: {{firstpassed}} passed, {{firstfailed}} failed. {{replaced}} more runs were replaced after a correction of the scripts or a new version. They are kept with their failures and the reasons, but not counted ([history](docs/11-results-and-regression.md#execution-history)).
- **Recommendation: ready for user acceptance testing, not ready for release.** Still needed: three acceptance cases, a check in {{browsersleft}}, a screen reader check, and decisions on [six open questions](docs/02-requirements.md#open-questions).

The history is worth more than the pass rate. On build 0.9.1 no scripted case failed, yet AI-assisted exploratory sessions still found seven defects. On the candidate 1.0.0 nearly everything passed, yet a code review still found {{byreview}}. And when everything had passed on Windows, runs in other browser engines and under load showed three more, one of them through a single lost click ([WF-031](docs/09-defects.md)).

## Who did what

| Activity | Extent | Done by |
|---|---|---|
| Goal, scope and quality rules | A first draft with 29 cases | Ali Raza |
| Test design: requirements, scenarios, step-by-step cases | {{requirements}} requirements, {{cases}} cases | AI assistant, under these rules |
| Automated execution | {{executions}} records in {{runs}} runs | Playwright scripts in real browsers, [locally and in GitHub Actions](docs/11-results-and-regression.md#execution-history) |
| Exploratory testing | 8 charters, {{byexplore}} defects | AI assistant that operated the application step by step ([sessions](docs/10-exploratory-testing.md)) |
| Code and document reviews | 4 reviews, {{byreview}} defects | AI reviewers in a separate context ([review log](docs/14-review-log.md)) |
| Execution by a person | **None** | |

Every result in the workbook names its method.

## Why these workflows

Admissions software fails in the same places again and again: a role sees too much in an export, a late appointment moves to the next day, two people save over each other, access continues after consent ends. The [product overview](docs/01-product-overview.md) shows where each risk is tested.

## Try the application

You need [Node.js](https://nodejs.org) 22.18 or newer. No account, no database, no internet connection after the installation.

```
npm install
npm start
```

Open http://localhost:4310 and log in as `imogen.fairweather` (Intake Coordinator), `marguerite.ashdown` (Admissions Manager) or `osric.penhallow` (Billing User). The demonstration password for all accounts is `Wrenfield-Demo-1`. The [execution guide](docs/08-execution-guide.md) lists all roles.

## Reproduce a planted fault and compare

1. Start the faulty build: `npm run start:faulty`. It opens at http://localhost:4311 and shows a red banner.
2. Log in as `osric.penhallow`. Open REF-1014: no clinical notes. Go to Referrals, export the list and search the file for `NOTE-MARKER-7731`: the note is there.
3. Repeat step 2 on the normal application (`npm start`): the text and its column are gone.
4. Log in as `linnea.marsh` (Clinician) and export again: the notes are in the file. So the search is able to find them.

The genuine defects are in earlier builds. The scripts repeated each of them three times before and once after the correction, with the same steps. See [before and after](evidence/README.md#defects-before-and-after).

## What is where

| Folder | Content |
|---|---|
| [deliverables](deliverables/) | Workbook, [seven PDF reports](deliverables/reports/), [CSV files](deliverables/csv/) for import |
| [docs](docs/) | [Requirements](docs/02-requirements.md), [user stories](docs/03-user-stories.md), [roles](docs/04-roles-and-permissions.md), [workflows](docs/05-workflows.md), [data dictionary](docs/06-data-dictionary.md), [test strategy](docs/07-test-strategy.md), [exploratory testing](docs/10-exploratory-testing.md), [architecture](docs/12-architecture.md), [review log](docs/14-review-log.md), [from draft to suite](docs/15-from-draft-to-suite.md) |
| [evidence](evidence/) | Gallery with {{evidence}} numbered items, exported files, video |
| `qa` | Requirements, cases and defects as data, scripts, raw results of every run, including the replaced ones |
| `client`, `server`, `shared` | The application |
| `tools` | Programs that build documents, workbook and PDFs from the recorded results |

## Disclosures and limits

- **Fictional.** Names, identifiers, providers and payers are invented. The requirements are invented as well and say nothing about healthcare law, privacy regulation or clinical practice.
- **AI assistance.** An AI assistant built the application, scripts and documents and carried out the recorded executions and reviews. The method "Human manual execution" exists in the workbook but no result has it.
- **Not executed:** three acceptance cases, the screen reader case and Safari on Apple devices (CMP-05).{{blockedtext}} In the WebKit engine, typing a date could not be tested (REP-10 is blocked there), because that test build ignores typed digits in every date field.
- **Demonstration time.** The clock of the application starts at Monday 14 December 2026, 09:00 Eastern Time. "Today" in the test cases means that date.
- **Language.** Application and documents use British English.
- **One origin.** Requirements, application and tests come from the same project. Independent requirements would find other gaps.
- **Out of scope:** load, security and recovery testing. The permission cases check functional rules only.

## About

**Ali Raza**, Senior QA and AI QA Engineer. More than 9 years in QA, Top Rated Plus on Upwork with over 21,000 hours.

You may read and run this project to evaluate my work. No licence for other use is granted.
