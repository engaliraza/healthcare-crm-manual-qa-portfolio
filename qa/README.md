# QA data, scripts and results

| Folder | Content |
|---|---|
| `data` | Requirements, test cases, defects, exploratory sessions and the list of runs. All documents are generated from these files |
| `automation` | Scripts that carry out the test cases in a browser and write down what they see. An execution aid, not the subject of this portfolio |
| `results` | One file per run with every record, and `reproduction.json` with the before-and-after check of every defect |

## What a record contains

`actual` holds values read from the application. `differences` lists where they do not meet the requirement. `stopped` says why a case could not continue. `method` is set by the script, which counts screens and direct requests.

```json
{
  "id": "SCH-07",
  "build": "1.0.1",
  "status": "Passed",
  "actual": ["12:30 MST: This patient already has an appointment from 14:00 to 15:00 EST …", "13:00 MST: booked"],
  "differences": []
}
```

How to run the scripts: [execution guide, section 6](../docs/08-execution-guide.md#6-repeat-the-scripted-execution).
