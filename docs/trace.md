# Trace table (assigned to Theo)

Every screen traces back to a reason it exists. If a screen has no row here, cut
it. If a P0 requirement has no screen, flag it.

Status (checked 2026-12-03): **all 12 must-have rows have a merged screen, and
7 of 13 P1 rows are built for Phase 2. No P2 row is built.** Rows follow the
PRD Google Doc (updated 2026-11-17): 27 requirements in 28 rows, because the
baseline reset is split into an engine row and a screen row. Must-haves (P0)
come first. Fill in the module, screen and demo step as each module is built.
The module's `manifest.ts` should list the same requirement ID.

| Req ID  | PRD requirement                                                                                                           | Phase    | Journey break (Miro) | Module (manifest id)                        | Screen / route                                | Persona                       | Demo step | Assigned to  | Status                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------- | ------------------------------------------- | --------------------------------------------- | ----------------------------- | --------- | ------------ | ------------------------ |
| J1-B1-a | Ranked risk list with top reasons                                                                                         | P0       | J1 B1                | `clinic-risk-list`                          | `/clinic/risk-list`                           | J. Alvarez, Maria G.          |           | Theo         | Built                    |
| J1-B1-b | Filter the list to new patients or overdue tasks                                                                          | P0       | J1 B1                | `clinic-risk-list`                          | `/clinic/risk-list`                           | J. Alvarez, Omar F., Tom L.   |           | Theo         | Built                    |
| J1-B2-a | Each flag becomes a task with a suggested next step and a 5-day clock                                                     | P0       | J1 B2                | `clinic-risk-list`                          | `/clinic/risk-list`                           | Maria G.                      |           | Theo         | Built                    |
| J1-B2-b | Open tasks escalate to the clinic manager at day 5, plus weekly summary                                                   | P0       | J1 B2                | `clinic-escalations`                        | `/clinic/escalations`                         | Tom L., clinic manager        |           | Theo         | Built, no weekly summary |
| J1-B2-c | Log what was done and what happened, and the outcome feeds the model                                                      | P0       | J1 B2                | `clinic-risk-list`                          | `/clinic/risk-list`                           | Maria G.                      |           | Theo         | Built                    |
| J1-B2-d | Dismiss a flag as not at risk, so the model learns                                                                        | P0       | J1 B2                | `clinic-risk-list`                          | `/clinic/risk-list`                           | Robert K.                     |           | Theo         | Built                    |
| J1-X-a  | Prescription change in Sharesource resets the baseline (engine logic)                                                     | P0       | None                 | `under-the-hood-systems`                    | `/under-the-hood`                             | Dev S.                        |           | Davin        | Built                    |
| J1-X-b  | Show the baseline reset to the nurse on the patient's row                                                                 | P0       | None                 | `clinic-risk-list`                          | `/clinic/risk-list`                           | Dev S.                        |           | Theo         | Built                    |
| J2-B2-a | New patients scored with tighter thresholds for their first 90 days                                                       | P0       | J2 B2                | `under-the-hood-systems`                    | `/under-the-hood`                             | Omar F.                       |           | Davin        | Built                    |
| J2-B2-b | Day 0 to 90 view of new patients                                                                                          | P0       | J2 B2                | `clinic-new-patients`                       | `/clinic/new-patients`                        | Lena W., Omar F.              |           | Theo         | Built                    |
| J2-X-a  | Nurse codes the reason when a patient leaves home PD (required field)                                                     | P0       | None                 | `clinic-risk-list`                          | `/clinic/risk-list`                           | None yet                      |           | Theo         | Built                    |
| J2-X-b  | Patient can withdraw consent, and their data stops flowing                                                                | P0       | None                 | `patient-consent`                           | `/patient/sharing`                            | None yet                      |           | Dylan        | Built                    |
| J2-X-c  | Patient or care partner can message the nurse when they can't take a call (proposed, not in the PRD yet, Theo to confirm) | Proposed | None                 | `patient-messages`, `clinic-messages`       | `/patient/messages`, `/clinic/messages`       | Maria G. and her care partner |           | Theo, Dylan  | Built                    |
| J2-X-d  | Patient or care partner can read MyPD in Spanish (demo addition, not in the PRD yet, team to confirm)                     | Proposed | None                 | All `patient-*` modules                     | Every `/patient/*` screen                     | Maria G. and her care partner |           | Grace, Dylan | Built                    |
| J1-B1-c | One patient view with cycler trends, supply use and recent visits                                                         | P1       | J1 B1                |                                             |                                               | Ana P.                        |           | Theo         | Not started              |
| J1-B2-e | Refer a high-risk new patient to the transitional care team                                                               | P1       | J1 B2                |                                             |                                               | Maria G.                      |           | Theo         | Not started              |
| J1-B3-a | Short summary of each resolved task goes into the clinic EHR                                                              | P1       | J1 B3                |                                             |                                               | Maria G.                      |           | Theo         | Not started              |
| J2-B3-a | Home visit in week one and follow-ups for the highest-risk new patients                                                   | P1       | J2 B3                |                                             |                                               | Maria G.                      |           | Theo         | Not started              |
| J2-B3-b | High-risk patients keep getting check-ins after day 90                                                                    | P1       | J2 B3                |                                             |                                               | Day-85 patient (to be named)  |           | Theo         | Not started              |
| J2-B1-a | Patients see an estimate of the supplies they have left                                                                   | P1       | J2 B1                | `patient-home`, `patient-supplies`          | `/patient`, `/patient/supplies`               | Jamal R., Maria G.            |           | Dylan        | Built                    |
| J2-B1-b | Confirm a suggested reorder in one tap and pick a delivery window                                                         | P1       | J2 B1                | `patient-supplies`, `vantive-travel-orders` | `/patient/supplies`, `/vantive/travel-orders` | Jamal R., Maria G.            |           | Dylan        | Built                    |
| J2-B1-d | Care partner added in MyPD to confirm reorders and get alerts                                                             | P1       | J2 B1, J3 B3         | `patient-care-team`                         | `/patient/care-team`                          | Maria G. and her care partner |           | Dylan        | Built                    |
| J2-B1-e | Nurse records whether they reached the patient or the care partner                                                        | P1       | J2 B1, J3 B3         | `clinic-risk-list`                          | `/clinic/risk-list`                           | Maria G. and her care partner |           | Theo         | Built                    |
| J3-B2-a | Enter trip dates and address once, and a sized order goes to the Club                                                     | P1       | J3 B2                | `patient-trip`, `vantive-travel-orders`     | `/patient/trip`, `/vantive/travel-orders`     | Maria G.                      |           | Dylan        | Built                    |
| J3-B2-b | Home delivery shifts around the trip automatically                                                                        | P1       | J3 B2                | `vantive-travel-orders`                     | `/vantive/travel-orders`                      | Maria G.                      |           | Davin        | Built                    |
| J3-X-a  | Nurse sees the trip in the caseload and approves it and airline letter                                                    | P1       | None                 | `clinic-trips`                              | `/clinic/trips`                               | Maria G.                      |           | Theo         | Built                    |
| J3-X-b  | Leftover travel supplies are counted into the next home delivery                                                          | P1       | None                 |                                             |                                               | Maria G.                      |           | Davin        | Not started              |
| J2-B1-c | Reorders happen automatically once the forecast proves accurate                                                           | P2       | J2 B1                |                                             |                                               | Jamal R.                      |           | Davin        | Not started              |
| J3-B1-a | Trip readiness check in MyPD: doable or not, lead time and checklist                                                      | P2       | J3 B1                |                                             |                                               | Maria G.                      |           | Dylan        | Not started              |
| J3-B3-a | Alert patient and nurse if the travel delivery isn't confirmed in time                                                    | P2       | J3 B3                |                                             |                                               | Maria G.                      |           | Dylan        | Not started              |

## Must-haves with no screen yet

None. Checked on 2026-12-03: every P0 row has a merged screen, and that
module's `manifest.ts` lists the ID. The two engine rows (`J1-X-a`, `J2-B2-a`)
are shown to the presenter in the under the hood view.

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
