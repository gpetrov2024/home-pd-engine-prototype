# Trace table (assigned to Theo)

Every screen traces back to a reason it exists. If a screen has no row here, cut
it. If a P0 requirement has no screen, flag it.

Status: **one row per PRD requirement. One module is in progress (the clinic
risk list, #30), and all 12 must-have rows stay flagged until a screen is
merged.** Rows follow the PRD Google Doc (updated 2026-11-17): 27 requirements
in 28 rows, because the baseline reset is
split into an engine row and a screen row. Must-haves (P0) come first. Fill in the
module, screen and demo step as each module is built. The module's
`manifest.ts` should list the same requirement ID.

| Req ID  | PRD requirement                                                                                                           | Phase    | Journey break (Miro) | Module (manifest id)                  | Screen / route                          | Persona                       | Demo step | Assigned to | Status              |
| ------- | ------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------- | ------------------------------------- | --------------------------------------- | ----------------------------- | --------- | ----------- | ------------------- |
| J1-B1-a | Ranked risk list with top reasons                                                                                         | P0       | J1 B1                | `clinic-risk-list`                    | `/clinic/risk-list`                     | J. Alvarez, Maria G.          |           | Theo        | In progress (#30)   |
| J1-B1-b | Filter the list to new patients or overdue tasks                                                                          | P0       | J1 B1                | `clinic-risk-list`                    | `/clinic/risk-list`                     | J. Alvarez, Omar F., Tom L.   |           | Theo        | In progress (#30)   |
| J1-B2-a | Each flag becomes a task with a suggested next step and a 5-day clock                                                     | P0       | J1 B2                | `clinic-risk-list`                    | `/clinic/risk-list`                     | Maria G.                      |           | Theo        | In progress (#33)   |
| J1-B2-b | Open tasks escalate to the clinic manager at day 5, plus weekly summary                                                   | P0       | J1 B2                | `clinic-escalations`                  | `/clinic/escalations`                   | Tom L., clinic manager        |           | Theo        | In progress (#35)   |
| J1-B2-c | Log what was done and what happened, and the outcome feeds the model                                                      | P0       | J1 B2                | `clinic-risk-list`                    | `/clinic/risk-list`                     | Maria G.                      |           | Theo        | In progress (#34)   |
| J1-B2-d | Dismiss a flag as not at risk, so the model learns                                                                        | P0       | J1 B2                | `clinic-risk-list`                    | `/clinic/risk-list`                     | Robert K.                     |           | Theo        | In progress (#34)   |
| J1-X-a  | Prescription change in Sharesource resets the baseline (engine logic)                                                     | P0       | None                 |                                       |                                         | Dev S.                        |           | Davin       | Flag: no screen yet |
| J1-X-b  | Show the baseline reset to the nurse on the patient's row                                                                 | P0       | None                 | `clinic-risk-list`                    | `/clinic/risk-list`                     | Dev S.                        |           | Theo        | In progress (#43)   |
| J2-B2-a | New patients scored with tighter thresholds for their first 90 days                                                       | P0       | J2 B2                |                                       |                                         | Omar F.                       |           | Davin       | Flag: no screen yet |
| J2-B2-b | Day 0 to 90 view of new patients                                                                                          | P0       | J2 B2                | `clinic-new-patients`                 | `/clinic/new-patients`                  | Lena W., Omar F.              |           | Theo        | In progress (#42)   |
| J2-X-a  | Nurse codes the reason when a patient leaves home PD (required field)                                                     | P0       | None                 | `clinic-risk-list`                    | `/clinic/risk-list`                     | None yet                      |           | Theo        | In progress (#43)   |
| J2-X-b  | Patient can withdraw consent, and their data stops flowing                                                                | P0       | None                 |                                       |                                         | None yet                      |           | Dylan       | Flag: no screen yet |
| J2-X-c  | Patient or care partner can message the nurse when they can't take a call (proposed, not in the PRD yet, Theo to confirm) | Proposed | None                 | `patient-messages`, `clinic-messages` | `/patient/messages`, `/clinic/messages` | Maria G. and her care partner |           | Theo, Dylan | In progress         |
| J1-B1-c | One patient view with cycler trends, supply use and recent visits                                                         | P1       | J1 B1                |                                       |                                         | Ana P.                        |           | Theo        | Not started         |
| J1-B2-e | Refer a high-risk new patient to the transitional care team                                                               | P1       | J1 B2                |                                       |                                         | Maria G.                      |           | Theo        | Not started         |
| J1-B3-a | Short summary of each resolved task goes into the clinic EHR                                                              | P1       | J1 B3                |                                       |                                         | Maria G.                      |           | Theo        | Not started         |
| J2-B3-a | Home visit in week one and follow-ups for the highest-risk new patients                                                   | P1       | J2 B3                |                                       |                                         | Maria G.                      |           | Theo        | Not started         |
| J2-B3-b | High-risk patients keep getting check-ins after day 90                                                                    | P1       | J2 B3                |                                       |                                         | Day-85 patient (to be named)  |           | Theo        | Not started         |
| J2-B1-a | Patients see an estimate of the supplies they have left                                                                   | P1       | J2 B1                |                                       |                                         | Jamal R., Maria G.            |           | Dylan       | Not started         |
| J2-B1-b | Confirm a suggested reorder in one tap and pick a delivery window                                                         | P1       | J2 B1                |                                       |                                         | Jamal R., Maria G.            |           | Dylan       | Not started         |
| J2-B1-d | Care partner added in MyPD to confirm reorders and get alerts                                                             | P1       | J2 B1, J3 B3         | `patient-care-team`                   | `/patient/care-team`                    | Maria G. and her care partner |           | Dylan       | In progress         |
| J2-B1-e | Nurse records whether they reached the patient or the care partner                                                        | P1       | J2 B1, J3 B3         |                                       |                                         | Maria G. and her care partner |           | Theo        | Not started         |
| J3-B2-a | Enter trip dates and address once, and a sized order goes to the Club                                                     | P1       | J3 B2                |                                       |                                         | Maria G.                      |           | Dylan       | Not started         |
| J3-B2-b | Home delivery shifts around the trip automatically                                                                        | P1       | J3 B2                |                                       |                                         | Maria G.                      |           | Davin       | Not started         |
| J3-X-a  | Nurse sees the trip in the caseload and approves it and airline letter                                                    | P1       | None                 | `clinic-trips`                        | `/clinic/trips`                         | Maria G.                      |           | Theo        | In progress (#39)   |
| J3-X-b  | Leftover travel supplies are counted into the next home delivery                                                          | P1       | None                 |                                       |                                         | Maria G.                      |           | Davin       | Not started         |
| J2-B1-c | Reorders happen automatically once the forecast proves accurate                                                           | P2       | J2 B1                |                                       |                                         | Jamal R.                      |           | Davin       | Not started         |
| J3-B1-a | Trip readiness check in MyPD: doable or not, lead time and checklist                                                      | P2       | J3 B1                |                                       |                                         | Maria G.                      |           | Dylan       | Not started         |
| J3-B3-a | Alert patient and nurse if the travel delivery isn't confirmed in time                                                    | P2       | J3 B3                |                                       |                                         | Maria G.                      |           | Dylan       | Not started         |

## Must-haves with no screen yet

Checked on 2026-12-01: the app only has a placeholder home screen for each area,
and no module lists a requirement ID yet, so every P0 requirement is flagged.
Remove a flag once a screen is built and its `manifest.ts` lists the ID.

| Req ID  | Must-have                                           | Where it should show up                                                       | Assigned to |
| ------- | --------------------------------------------------- | ----------------------------------------------------------------------------- | ----------- |
| J1-B1-a | Ranked risk list with top reasons                   | Clinic risk list (hero screen)                                                | Theo        |
| J1-B1-b | Filter to new patients or overdue tasks             | Filters on the clinic risk list                                               | Theo        |
| J1-B2-a | Task with a suggested next step and 5-day clock     | Task view opened from the risk list                                           | Theo        |
| J1-B2-b | Day-5 escalation to the clinic manager              | Clinic manager escalations screen                                             | Theo        |
| J1-B2-c | Outcome log that feeds the model                    | Outcome form on the task view                                                 | Theo        |
| J1-B2-d | "Not at risk" dismissal                             | Dismiss action on the risk list or task view                                  | Theo        |
| J1-X-a  | Baseline reset after a prescription change (engine) | Engine logic in the scoring model                                             | Davin       |
| J1-X-b  | Baseline reset shown to the nurse                   | Note on Dev S.'s row and task view, e.g. "Baseline reset after the Rx change" | Theo        |
| J2-B2-a | Tighter thresholds for the first 90 days            | Engine behavior. Needs a visible reason, e.g. on Omar F.                      | Davin       |
| J2-B2-b | Day 0 to 90 view of new patients                    | Clinic new patients screen                                                    | Theo        |
| J2-X-a  | Coded reason when a patient leaves home PD          | Exit reason form in the clinic workspace                                      | Theo        |
| J2-X-b  | Consent withdrawal stops data flowing               | Consent setting in MyPD                                                       | Dylan       |

Suggested ID format: `J<journey>-B<break>-<letter>` for requirements under a
journey break, and `J<journey>-X-<letter>` for requirements without one (e.g.
consent, exit reasons, prescription change).

Notes on how the IDs were chosen:

- Letters follow the order of each requirement in the PRD, so they stay stable
  when a requirement changes phase.
- The PRD groups four trip requirements under "J3 B1 and B2". On the Miro board,
  the B1 fix is the trip readiness check and the B2 fix is the one-step trip
  request, which includes the home delivery shift. Nurse approval and the
  airline letter belong to neither fix card, so they are `J3-X-a`.
- The two care partner requirements fix J2 B1 and J3 B3, so their IDs sit under
  J2 B1 and the break column lists both.
- "Assigned to" follows the folder each screen lives in (README). Rows where the
  engine does the work, such as the new-patient thresholds, go to Davin.
- The baseline reset is one PRD requirement split into two rows: `J1-X-a` is the
  engine logic (Davin) and `J1-X-b` is the clinic screen that shows it on Dev S.
  (Theo). Both module manifests should list their own ID.
- "One patient view" (`J1-B1-c`) follows the PRD, which lists it under daily
  triage (J1 B1) because it helps the nurse decide who needs a call. The Miro
  board's J1 B3 fix card bundles the same view with the EHR summary. The EHR
  summary keeps its B3 ID (`J1-B3-a`), and the patient view stays under B1.
- No persona yet covers leaving home PD or withdrawing consent. Dylan owns
  `docs/personas.md`.
