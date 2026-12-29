# Workflow diagrams

The diagrams show the required behaviour. The rules behind them are in [requirements](02-requirements.md).

## Referral status model (RULE-01)

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pending: create
    Pending: Pending approval
    Pending --> Approved: approve (not by its author)
    Pending --> Rejected: reject, with reason
    Rejected --> Pending: resubmit, with note
    Approved --> Scheduled: first booking
    Scheduled --> Approved: last booking cancelled
    Scheduled --> Admitted: date reached and cover valid
    Admitted --> Discharged: discharge, with outcome
    Pending --> Withdrawn: withdraw, with reason
    Rejected --> Withdrawn
    Approved --> Withdrawn
    Scheduled --> Withdrawn: bookings are cancelled
    Discharged --> [*]
    Withdrawn --> [*]
```

## From referral to admission, by role

```mermaid
flowchart LR
    subgraph Intake["Intake Coordinator"]
        A[Record referral] --> A2[Add insurance policy]
        C[Correct and resubmit]
        E[Book room and time]
    end
    subgraph Manager["Admissions Manager"]
        B{Decision}
        G{Date reached and<br/>cover verified?}
        H[Admitted]
        I[Discharged]
    end
    subgraph Billing["Billing User"]
        F[Verify policy]
    end
    A --> B
    B -- reject --> C --> B
    B -- approve --> E --> G
    A2 --> F --> G
    G -- no --> G2[Refused with reason]
    G -- yes --> H --> I
```

## Admission gate (RULE-03) as a decision table

| Condition | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Status is "Scheduled" | Yes | Yes | Yes | Yes | No |
| Facility date has reached the appointment date | Yes | Yes | Yes | No | any |
| A policy is "Verified" and valid today | Yes | No | No | any | any |
| Funding is self-pay | any | Yes | No | any | any |
| **Admission** | **Allowed** | **Allowed** | Refused | Refused | Refused |

Test case ADM-09 covers all five columns.

## Verification status of a policy

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pending: policy added
    Pending --> Verified
    Pending --> NotEligible: not eligible
    NotEligible: Not eligible
    Verified --> Expired
    NotEligible --> Pending: check again
    Expired --> Pending: check again
    Verified --> Pending: payer or identifier corrected
```

## Who sees a restricted record (RULE-05)

```mermaid
flowchart TD
    A[Role opens, searches, counts, reports or exports a patient] --> B{Record restricted?}
    B -- no --> Y[Shown]
    B -- yes --> C{Intake, Manager or Clinician?}
    C -- yes --> Y
    C -- no --> D{Consent names the role,<br/>is not withdrawn,<br/>granted date ≤ today ≤ expiry date?}
    D -- yes --> Y
    D -- no --> N["Not listed, not counted.<br/>Direct address: Record not available"]
```
