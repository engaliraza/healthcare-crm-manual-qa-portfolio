# Tools

These programs create the published files from the recorded results. Nobody types a figure by hand.

| Step | Command | Result |
|---|---|---|
| 1 | `node qa/automation/execute.mjs <run>` | `qa/results/<run>.json` |
| 2 | `node qa/automation/reproduce.ts` | Before-and-after check of every defect |
| 3 | `node qa/automation/walkthrough.ts` | Video and stills |
| 4 | `node tools/build-evidence.mjs` | Numbered pictures and the gallery |
| 5 | `node tools/build-docs.mjs` | Generated documents, CSV files, README |
| 6 | `node tools/build-workbook.mjs` | Workbook with formulas |
| 7 | `tools/finish-workbook.ps1` | Charts and calculated values, needs Microsoft Excel on Windows |
| 8 | `node tools/clean-workbook.mjs <file>` | Removes traces of the computer from the file |
| 9 | `node tools/check-workbook.mjs` | Compares every dashboard figure with the raw records |
| 10 | `node tools/build-pdfs.mjs` | PDF reports |
| 11 | `node tools/check-links.mjs` | Checks all links |

Steps 4 and 5 need the pictures of the last run, which are kept in a working folder that is not part of the repository.

`tools/profile.mjs` holds the public addresses for the PDF reports. `tools/pack-results.mjs` holds the short results of the sample pack. Each of them names its proof in the execution record, and step 10 stops if the proof is missing.

GitHub Actions runs `npm run check:records`, `check:workbook`, `check:links`, every scripted case and the ten planted faults. `ci-summary.mjs` joins the records of its parts.
