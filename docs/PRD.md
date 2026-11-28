# Home PD Retention Engine (Microsoft x Vantive): PRD

> Copied from the team's PRD (author: Theo Norkin, status: DRAFT, updated 2026-11-02)
> so Claude Code and the team can read it in the repository. Please make any
> changes in the Google Doc first, and then copy them into this file within the
> same week (assigned to Theo).
> Later decisions not yet in this draft are listed at the bottom.

## Problem

Many patients who start peritoneal dialysis (PD) at home drift off it, and their care team usually finds out after the slide has started, because the warning signs are scattered and nothing turns them into timely action.

- Over 30% of home PD patients move to in-center hemodialysis within two years, and over 40% of PD failures happen in year one (DaVita 2026, Int J Nephrol 2015).
- New patients get 5 to 8 days of training, then support drops to monthly visits. About 30% are non-adherent in their first month (IJNRD 2023; Baxter, n=399).
- Nurses see single skipped or short treatments in Sharesource after they happen, with no ranking of who is drifting. Cycler data doesn't reach the clinic EHR, so the clues sit in separate systems (Checkpoint 5, pp. 6, 11).
- Vantive's Telecare monitoring and new-patient outreach both stop at day 90, while risk stays high all year.
- Patients carry the logistics themselves: counting boxes, reordering by phone, and arranging travel supplies weeks ahead through a manual process (Checkpoint 5, pp. 14-15).

## Vision and opportunity

Keep more patients on home PD by spotting who is drifting early and making sure someone acts within days, using data Vantive already collects. (See the Google Doc for the supporting figures and sources.)

## Target use cases

Working segments until segmentation and interviews confirm them. Each maps to a journey on the Miro board, in priority order.

1. As a **home PD nurse managing a caseload**, I need to know each morning which patients are drifting and what to do about it, so I can act before they slip.
2. As a **new home PD patient in my first 90 days, with my care partner**, I need help building the routine and managing supplies, so I don't give up and go back in-center.
3. As an **established patient planning a trip**, I need my supplies to arrive and my care team in the loop, so travel doesn't feel too risky to try.

## Landscape

- **Sharesource (Vantive):** two-way remote monitoring for connected APD cyclers. Flags skipped or short treatments and lets nurses change prescriptions remotely, but doesn't rank who is drifting.
- **PD Telecare and new-patient outreach (Vantive):** a Vantive nurse watches alarm trends and alerts the clinic nurse, for the first 90 days only.
- **Global Travel Club (Vantive):** specialists arrange supply delivery to a travel destination by phone and ask for as much notice as possible.
- **Pinpoint Delivery (Vantive):** live tracking for home deliveries. Unknown whether it covers travel orders.
- **DaVita:** built its own machine-learning dropout model.

## Proposed solution

A retention engine for home PD: it scores every patient nightly from cycler data, turns high-risk flags into a nurse task with a 5-day clock, and later links supplies, transitional care visits and trips to the same data. v1 is a two-clinic pilot of the nurse workflow. Supply, visits and travel follow once the pilot passes its gate.

**Top 3 v1 value props**

1. The nurse sees who is drifting, ranked, with the reasons
2. Every flag becomes a call within 5 days, so help arrives before the patient slips
3. A new patient's first skipped treatments are caught within days

**Goals:** keep more patients on home PD, starting with new patients in their first 90 days. Make sure every high-risk flag leads to contact within 5 days. Give nurses less searching, not more work. Prove the economics before adding costly actions such as home visits.

**Non-goals:** making clinical decisions (the engine suggests, the nurse and nephrologist decide). Replacing Sharesource, the EHR or the Travel Club. Home visits, smart reorder and Trip Planner in v1 (Phases 2 and 3). How it is built (architecture belongs to Davin's work).

## Conceptual model

- **Risk score:** a nightly score for each patient from weeks of cycler trends (short or skipped treatments, fluid removal, alarms). New patients get tighter thresholds for their first 90 days.
- **Flag:** a patient above the threshold, shown with the top reasons. Flags are capped per nurse so the list stays workable.
- **Task:** what a flag becomes for the nurse: a suggested next step (call, retraining, prescription review or referral) and a 5-day clock.
- **Escalation:** a task still open at day 5 goes to the clinic manager.
- **Outcome log:** what the nurse did and what happened. It feeds the model.
- **Supply forecast (Phase 2):** supplies on hand, estimated from cycler use. Drives smart reorder and Trip Planner.
- **Visit (Phase 2):** a transitional care visit for a high-risk new patient, timed with a delivery.

## Requirements

Legend: **[P0]** v1 pilot, must have · **[P1]** Phase 2, after Gate 1 · **[P2]** Phase 3, nice to have.
IDs like "J1 B1" mean Journey 1, break 1 on the Miro board.

### Journey 1: Nurse managing a caseload

Daily triage (fixes J1 B1)

- [P0] Nurses see one list of their patients ranked by risk, with the top reasons for each flag.
- [P0] Nurses can filter the list to new patients or overdue tasks.
- [P1] Nurses see cycler trends, supply use and recent visits in one patient view.

Acting on a flag (fixes J1 B2)

- [P0] Each flag becomes a task with a suggested next step and a 5-day clock.
- [P0] Open tasks escalate to the clinic manager at day 5.
- [P0] Nurses log what they did and what happened, and the outcome feeds the model.
- [P0] Nurses can dismiss a flag as not at risk, so the model learns.
- [P1] Nurses can refer a high-risk new patient to the transitional care team.

Documentation (fixes J1 B3)

- [P1] A short summary of each resolved task goes into the clinic EHR, so nothing is typed twice.

Changes

- [P0] When a nurse changes a prescription in Sharesource, the model resets that patient's baseline.

### Journey 2: New patient's first 90 days

Early warning (fixes J2 B2)

- [P0] New patients are scored with tighter thresholds for their first 90 days, so early skips create a flag within days.
- [P0] Nurses can see new patients on a day 0 to 90 view.

Support past day 90 (fixes J2 B3)

- [P1] The highest-risk new patients get a home visit in week one and follow-ups over 6 to 8 weeks, timed with deliveries, with a summary sent to the clinic nurse. Needs anti-kickback review first.
- [P1] Patients who stay high-risk keep getting check-ins after day 90.

Supplies at home (fixes J2 B1)

- [P1] Patients see an estimate of the supplies they have left, based on cycler use.
- [P1] Patients confirm a suggested reorder in one tap and pick a delivery window.
- [P2] Reorders happen automatically once the forecast proves accurate.

Leaving home PD

- [P0] When a patient moves in-center, gets a transplant or dies, the reason is coded, which gives the model its outcome labels.
- [P0] Patients can withdraw consent, and their data stops flowing to the engine.

### Journey 3: Patient planning a trip

Deciding and requesting (fixes J3 B1 and B2)

- [P2] Patients can check a trip idea in MyPD and see whether it's doable, the lead time and a checklist.
- [P1] Patients enter dates and a delivery address once. Supplies are sized from their prescription and recent cycler use, and a pre-filled order goes to the Travel Club.
- [P1] The patient's home delivery shifts around the trip automatically.
- [P1] The nurse sees the trip in the caseload view and can approve it and the airline letter there.

Before leaving (fixes J3 B3)

- [P2] Patients and nurses are alerted if the travel delivery isn't confirmed a few days before departure.

Coming home

- [P1] Leftover travel supplies are counted into the next home delivery.

## Release phases and gates (summary)

- **v1 pilot:** 2 clinics, patients on connected cyclers, the P0 features.
- **Gate 1:** coded exit reasons, scores beat Sharesource rules at equal call volume, and at least half of flags get contact within 5 days.
- **Phase 2:** the P1 features. **Phase 3:** the P2 features and more clinics.

## Decisions made after this draft (to fold into the Google Doc)

- The prototype shows the **full product by default**. Release phases appear only when the presenter turns on phase labels, or switches to "v1 pilot only".
- **One platform, fake sign-in, role-based routing** for every role, rather than separate apps.
- Microsoft systems in scope per Davin's architecture review (Nov 4): Fabric (mirroring Snowflake, so v1 stays on AWS), Entra, Purview, Power BI, Teams, Copilot Studio, with Dynamics 365 Field Service in Phase 2. Confirm in `docs/architecture.md`.
- Day-5 escalations go to the clinic manager. Nurse actions (call outcomes, "not at risk" dismissals, coded exit reasons) flow back to the data layer.
