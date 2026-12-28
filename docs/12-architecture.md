# Architecture

One process, one file, no external services. The goal is that anybody with Node.js can start it in a minute.

```mermaid
flowchart LR
    B["Browser<br/>React, TypeScript"] -- "JSON over HTTP<br/>localhost only" --> S["Server<br/>Node.js, Express"]
    S --> D[("SQLite file<br/>data/wrenfield.db")]
    R["shared/domain.ts<br/>rules and permissions"] -.-> B
    R -.-> S
    F["server/faults.ts<br/>controlled faults"] -. "only start-faulty.ts<br/>can enable" .-> S
```

| Part | Role |
|---|---|
| `client/` | Screens. Gives early feedback on input, but decides nothing |
| `server/app.ts` | All requests, permission checks and business rules |
| `server/queries.ts` | Lists, history and exports. Contains the one rule for restricted records that every query uses |
| `server/http.ts` | Login, sessions, audit entries, CSV |
| `server/clock.ts` | Demonstration clock and time zone conversion |
| `server/seed.ts` | Starting data and reset |
| `shared/domain.ts` | Permissions, status models and validation used on both sides |
| `qa/` | Requirements, test cases, execution scripts and results |

## Decisions

| Decision | Reason |
|---|---|
| The server checks every permission and rule again | The screen can be bypassed. Tests RB-04, RB-06 and RB-09 do exactly that |
| The role is read from the database for each request | A role change or deactivation works at once, also in open sessions |
| Facility times are formatted on the server | The browser cannot shift a date, because it never converts one |
| Booking checks and saves run in one write transaction | Two simultaneous requests cannot both see a free room |
| Edited records carry a version number | An outdated page cannot overwrite a newer change |
| Built-in SQLite of Node.js | No database installation and no native modules |

## Controlled faulty build

`npm run start:faulty` starts a separate copy with its own port (4311) and its own data file. It shows a red banner on every screen. The normal application never enables a fault, and there is no setting, address or screen that could do so. Test case SMK-02 checks this.
