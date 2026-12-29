# Healthcare CRM: manual QA portfolio

How I test a workflow-heavy web application: from requirements and test design to evidence, defect reports, retest and a release recommendation. The subject is **Wrenfield Admissions**, a working admissions CRM with six roles, two facilities and two time zones.

> **Fictional demonstration.** The application and everything in it are invented and were developed with AI assistance. This is not client work and not evidence of earlier commercial healthcare CRM projects. Results come from scripts in a real browser and AI-assisted sessions; no person has executed the cases yet. [All disclosures](#disclosures-and-limits)

## Start here

| You want to see | Open |
|---|---|
| **The best sample, one file** | **[QA Sample Pack (PDF)](deliverables/reports/Healthcare-CRM-QA-Sample-Pack.pdf)**: ten test cases, three bug reports with pictures, retest, recommendation |
| How a defect is reported | [Bug Reports (PDF)](deliverables/reports/Healthcare-CRM-Bug-Reports.pdf) or the [defect register](docs/09-defects.md) |
| All test cases with results | [Excel workbook](deliverables/Healthcare-CRM-QA-Portfolio.xlsx), 16 linked sheets with a live dashboard |
| A result for management | [Executive QA Report (PDF)](deliverables/reports/Healthcare-CRM-Executive-QA-Report.pdf), two pages |
| One investigation as a video | [Silent walkthrough](evidence/walkthrough/), under a minute |

## One defect in two pictures

A Billing User must not see clinical notes. The screen hides them correctly. The export of the faulty build does not. ([CTL-01](docs/09-defects.md), found by test case RB-03)

| Faulty build | Normal build |
|---|---|
| ![The exported file contains the clinical notes](evidence/{{img:CTL-01:Defect:1}}) | ![The exported file has no clinical notes column](evidence/{{img:CTL-01:Corrected:1}}) |

## Results on build {{build}}

| Test cases | Executed | Passed | Failed | Blocked | Not executed |
|---|---|---|---|---|---|
| {{cases}} | {{executed}} ({{execrate}}) | {{passed}} | {{failed}} | {{blocked}} | {{notexecuted}} |

- **{{requirements}} requirements**, each linked to at least one test case ([traceability](docs/13-traceability.md)).
- **{{natural}} natural defects.** Nobody planned them: {{byfirst}} found by the first execution, {{byexplore}} by exploratory testing, {{byreview}} by an independent review. All are corrected and retested.
- **{{controlled}} controlled defects**, built into a separate faulty build to show that the suite detects them. It detected all of them.
- **{{runs}} runs, {{executions}} recorded executions.** The first run on the untouched build: {{firstpassed}} passed, {{firstfailed}} failed ([history](docs/11-results-and-regression.md)).
- **Recommendation: ready for user acceptance testing, not ready for release.** Acceptance by business users is missing.

Two lessons are worth more than the pass rate. On build 0.9.1 no scripted case failed, and exploring by hand still found seven defects. On the candidate 1.0.0 nearly everything passed, and a review still found {{byreview}}.

## Why these workflows

Admissions software fails in the same places again and again: a role sees too much in an export, a late appointment moves to the next day, two people save over each other, access continues after consent ends. The [product overview](docs/01-product-overview.md) shows where each risk is tested.

## Try the application

You need [Node.js](https://nodejs.org) 22.18 or newer. No account, no database, no internet connection after the installation.

```
npm install
npm start
```

Open http://localhost:4310 and log in as `imogen.fairweather` (Intake Coordinator), `marguerite.ashdown` (Admissions Manager) or `osric.penhallow` (Billing User). The demonstration password for all accounts is `Wrenfield-Demo-1`. The [execution guide](docs/08-execution-guide.md) lists all roles.

## Reproduce a defect and check the correction

1. Start the faulty build: `npm run start:faulty`. It opens at http://localhost:4311 and shows a red banner.
2. Log in as `osric.penhallow`. Open REF-1014: no clinical notes. Go to Referrals, export the list and search the file for `NOTE-MARKER-7731`: the note is there.
3. Repeat step 2 on the normal application (`npm start`): the text and its column are gone.
4. Log in as `linnea.marsh` (Clinician) and export again: she still receives the notes, so the correction did not remove too much.

The scripts repeated every defect three times before and once after the correction, with the same steps. See [before and after](evidence/README.md#defects-before-and-after).

## What is where

| Folder | Content |
|---|---|
| [deliverables](deliverables/) | Workbook, [seven PDF reports](deliverables/reports/), [CSV files](deliverables/csv/) for import |
| [docs](docs/) | [Requirements](docs/02-requirements.md), [user stories](docs/03-user-stories.md), [roles](docs/04-roles-and-permissions.md), [workflows](docs/05-workflows.md), [data dictionary](docs/06-data-dictionary.md), [test strategy](docs/07-test-strategy.md), [exploratory testing](docs/10-exploratory-testing.md), [architecture](docs/12-architecture.md), [review log](docs/14-review-log.md), [from draft to suite](docs/15-from-draft-to-suite.md) |
| [evidence](evidence/) | Gallery with {{evidence}} numbered items, exported files, video |
| `qa` | Requirements, cases and defects as data, scripts, raw results of every run |
| `client`, `server`, `shared` | The application |
| `tools` | Programs that build documents, workbook and PDFs from the recorded results |

## Disclosures and limits

- **Fictional.** Names, identifiers, providers and payers are invented. The requirements are invented as well and say nothing about healthcare law, privacy regulation or clinical practice.
- **AI assistance.** Application, scripts, documents and reviews were created with AI assistance.
- **Method.** Every result names how it was obtained. "Human manual execution" does not appear, because no person has executed the cases yet.
- **Not executed:** three acceptance cases, the screen reader case and Safari. **Blocked:** Firefox, whose local test build does not start.
- **One origin.** Requirements, application and tests come from the same project. Independent requirements would find other gaps.
- **Out of scope:** load, security and recovery testing. The permission cases check functional rules only.

## About

**Ali Raza**, Senior QA and AI QA Engineer. More than 9 years in QA, Top Rated Plus on Upwork with over 21,000 hours.

You may read and run this project to evaluate my work. No licence for other use is granted.
