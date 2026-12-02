# Home PD Retention Engine (Microsoft x Vantive): PRD

> Copied from the team's PRD Google Doc (author: Theo Norkin, status: written
> version, updated 2026-11-17, with the decisions section added 2026-12-01) so
> Claude Code and the team can read it in the repository. Please make any
> changes in the Google Doc first, and then copy them into this file within the
> same week (assigned to Theo).

## Problem

Many patients who start peritoneal dialysis (PD) at home drift off it, and their care team usually finds out after the slide has started, because the warning signs are scattered and nothing turns them into timely action.

- Over 30% of home PD patients move to in-center hemodialysis within two years, and over 40% of PD failures happen in year one (DaVita 2026, Int J Nephrol 2015).
- New patients get 5 to 8 days of training, then support drops to monthly visits. About 30% are non-adherent in their first month (IJNRD 2023; Baxter, n=399).
- Nurses see single skipped or short treatments in Sharesource after they happen, with no ranking of who is drifting and nothing that assigns the follow-up (Checkpoint 5, pp. 6, 11).
- Vantive's Telecare monitoring and new-patient outreach both stop at day 90, while risk stays high all year.
- Patients carry the logistics themselves: counting boxes, reordering by phone, and arranging travel supplies weeks ahead through a manual process (Checkpoint 5, pp. 14-15).

## Positioning

For home PD teams at mid-size dialysis chains, whose patients drift toward in-center care before anyone notices, the Home PD Retention Engine is a decision support tool that ranks who is drifting and turns each flag into a nurse follow-up within days. Unlike Sharesource alerts or PD Telecare, it covers the whole caseload all year, using data Vantive already collects.

Umbrella message: See who's drifting. Reach them within days. The care team makes every decision.

- Each home PD patient is worth up to about $15-19K a year in supply sales. That is an industry average, so it is revenue rather than margin and an upper bound for Vantive. Every patient kept home protects that revenue (Checkpoint 5, pp. 11, 23).
- Fast action looks like what matters, but it isn't proven yet. DaVita reports about 15% lower transfer risk over the next 2-3 months when a nurse acts within 5 days of a risk flag (company-reported, no sample size). In hospital kidney care, electronic alerts alone did not improve survival or kidney function across 6 trials with 40,146 patients (DaVita 2026, BMC Med 2024).
- Early support seems to work while it lasts: Vantive reports 72% lower first-90-day dropout in clinics enrolled in PD Telecare (Vantive internal data).
- For Microsoft: about $0.2-0.4M a year in direct revenue plus up to $1.8M in influenced licenses, and a pattern other home medtech companies could reuse (Checkpoint 5, pp. 4, 23).

### Who it's for

- Buyer: Vantive. The executive sponsor is still to be confirmed, candidates include the U.S. General Manager and the SVP of Digital Enterprise.
- Host and daily user: PD nurses at the home programs of a mid-size chain, with clinic managers owning day-5 escalations. U.S. Renal Care goes first (37,000+ patients, 200+ home programs), IRC (about 16,000 patients) is the alternative and second chain.
- Patients: Settling In and At Risk first, with early warning for New Starters. Stable patients join with smart reorder and Trip Planner.

### Why us

- Vantive holds the data and the relationships: nightly Sharesource cycler data, and multi-year agreements with U.S. Renal Care (Oct 2025) and IRC (Jul 2025) that already send Sharesource data to their EHR and include PD Telecare.
- Microsoft adds the workflow and the route to scale: a read-only mirror of Vantive's AWS data with no migration, a Dynamics 365 nurse app for each flag, and co-sell to the next chains.
- Against the alternatives: Sharesource doesn't rank who is drifting, Telecare stops at day 90, and DaVita builds its own model. Large chains are not targeted.

Claim limits: the engine ranks, flags and suggests, and the care team decides. We do not claim it prevents dropout, and outside outcome figures are labelled as such.

## Target use cases

Working segments until Topic A's segmentation and the Emory interviews confirm them. Each maps to a journey on the Miro board, in priority order.

1. As a **home PD nurse managing a caseload**, I need to know each morning which patients are drifting and what to do about it, so I can act before they slip.
2. As a **new home PD patient in my first 90 days, with my care partner**, I need help building the routine and managing supplies, so I don't give up and go back in-center.
3. As an **established patient planning a trip**, I need my supplies to arrive and my care team in the loop, so travel doesn't feel too risky to try.

## Landscape

- **Sharesource (Vantive):** two-way remote monitoring for connected APD cyclers. It flags skipped or short treatments and lets nurses change prescriptions remotely, but doesn't rank who is drifting.
- **PD Telecare and new-patient outreach (Vantive):** a Vantive nurse watches alarm trends and alerts the clinic nurse, for the first 90 days only.
- **Global Travel Club (Vantive):** specialists arrange supply delivery to a travel destination by phone and ask for as much notice as possible. Fresenius lists 2 weeks for domestic trips and 10 weeks for international ones.
- **Pinpoint Delivery (Vantive):** live tracking for home deliveries. We don't know yet whether it covers travel orders.
- **DaVita:** built its own machine-learning dropout model, which shows the approach works and that a large chain may prefer to build its own.
- **Chain-built AI:** IRC markets its own AI (InnovAItive) and partnered with DeLorean AI in 2023, so mid-size chains may also prefer their own tools.

## Proposed solution

A retention engine for home PD: it scores every patient nightly from cycler data, turns high-risk flags into a nurse task with a 5-day clock, and later links supplies, transitional care visits and trips to the same data.

Phase 1 is a two-clinic pilot of the nurse workflow. Supply, visits and travel follow once the pilot passes its gate.

**Top 3 Phase 1 value props**

1. The nurse sees who is drifting, ranked, with the reasons
2. Every flag becomes a call within 5 days, so help arrives before the patient slips
3. A new patient's first skipped treatments are caught within days, before anyone would notice today

### Goals

- Keep more patients on home PD, starting with new patients in their first 90 days.
- Make sure at least 75% of high-risk flags lead to contact within 5 days.
- Give nurses less searching, and keep new follow-up under 10% of their week.
- Prove the economics for Vantive before adding costly actions such as home visits.

### Non-goals

- Making clinical decisions. The engine suggests, the nurse and nephrologist decide.
- Replacing Sharesource, the EHR or the Travel Club. The engine builds on them.
- Home visits, smart reorder and Trip Planner in Phase 1. They follow in Phases 2 and 3.
- How it is built. Architecture and the path from AWS to Microsoft belong to Topic C.

### How value is proven

KPI tree: value kept = patients reached × 12% dropout × save rate × $17K a year, where save rate = exits flagged early × flags reached in 5 days × patients back on track. At 60% × 75% × 15% the save rate is about 6.75%, not the flat 15% in the GTM deck (Checkpoint 7, p. 28), or about $1.0M a year at 7,500 patients reached. The 60% awaits the back-test.

Gates by tranche: each tranche opens only when its gate is met.

| Tranche      | Measures and targets                                                                                                                                                              | Data source                                              | Rule                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| T1 Pilot     | 75%+ of flags contacted in 5 days. Engine beats Sharesource alerts at flagging exits 30+ days ahead (back-test). 80%+ of exits coded.                                             | Dynamics 365 task log, Sharesource in Fabric, exit codes | Go if all met. 50 to 75%: fix. Under 50%: stop                  |
| T2 Prove     | Flagged patients back on track in 30 days more often than shadow-scored ones. 90-day transfer about 15% lower (likely, not proven). Cost per patient kept under a year of margin. | Sharesource, exit codes, Azure cost data                 | Go if all met. Transfer unclear: extend 6 months. No gain: stop |
| T3 Replicate | IRC at 75%+ in 5 days, with at least half of U.S. Renal Care's transfer cut. One value-based payer. Pooled dropout lower over 2 years.                                            | Dynamics 365, Sharesource, IRC EMR link                  | Go if all met                                                   |
| T4 Scale     | Value kept above run cost each quarter. Dropout below 12%. New sites at 75%+ within 90 days.                                                                                      | Topic C model, Azure billing, Vantive supply data        | Review after 2 quarters below 1.0                               |

Dropout is tested in T3, not T2. One year at ~1,250 patients per arm can only detect a drop of ~28% or more against the ~15% assumed, so T2 compares flagged patients with shadow-scored ones. Both chains over 2 years detect ~18%.

Nurse capacity: the 5-day clock fits. At the Sharesource alarm rate of 10% of patients a week (Huang et al., Blood Purif 2026), a 22-patient program gets about 2 flags and 1.6 nurse hours a week, 4% of one nurse's week (14% in a heavy case), using the mix of 84% calls and 11% home visits in Dey et al. (SAGE Open Med 2016). Home visits take a third of that time, so the playbook is phone first. The hours land on the clinic and feed Topic C's cost model.

## Conceptual model

The key things a user needs to understand:

- **Risk score:** a nightly score for each patient from weeks of cycler trends (short or skipped treatments, fluid removal, alarms). New patients get tighter thresholds for their first 90 days. Programs not yet live are scored silently (shadow scoring) as a comparison group.
- **Flag:** a patient above the threshold, shown with the top reasons. Flags are capped per nurse (10 a week) so the list stays workable.
- **Task:** what a flag becomes for the nurse: a suggested next step, phone first (call, retraining, prescription review or referral), and a 5-day clock.
- **Escalation:** a task still open at day 5 goes to the clinic manager.
- **Outcome log:** what the nurse did, what happened and, if the patient leaves PD, why. It feeds the model, so it learns which flags and actions work.
- **Supply forecast (Phase 2):** supplies on hand, estimated from cycler use. It drives smart reorder and Trip Planner.
- **Visit (Phase 2):** a transitional care visit for a high-risk new patient, timed with a delivery.

The full today vs. with-the-engine swimlanes are on the Miro board.

## Requirements

Requirements are grouped by the three journeys mapped on the Miro board, in priority order. Each one fixes a break from the bottleneck analysis (J1 B1 = Journey 1, break 1). Each requirement's trace ID is in [docs/trace.md](trace.md).

Legend: **[P0]** Phase 1, must have · **[P1]** Phase 2, after Gate 1 · **[P2]** Phase 3, nice to have.

### Journey 1: Nurse managing a caseload

Daily triage (fixes J1 B1)

- [P0] Nurses see one list of their patients ranked by risk, with the top reasons for each flag.
- [P0] Nurses can filter the list to new patients or overdue tasks.
- [P1] Nurses see cycler trends, supply use and recent visits in one patient view.

Acting on a flag (fixes J1 B2)

- [P0] Each flag becomes a task with a suggested next step from the playbook (phone first) and a 5-day clock.
- [P0] Open tasks escalate to the clinic manager at day 5, and a weekly summary of open flags goes to the team huddle.
- [P0] Nurses log what they did and what happened, including whether they followed the playbook or why not, and the outcome feeds the model.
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

- [P0] When a patient moves in-center, gets a transplant or dies, the nurse codes the reason in a required field (80% target).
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

### Care partner

Sharing the load (fixes J2 B1 and J3 B3)

Today the care partner counts boxes, reorders by phone, wakes for alarms and chases travel deliveries. The supply forecast, trip request and earlier nurse call take that work on.

- [P1] With the patient's consent, a care partner can be added in MyPD to confirm reorders and receive trip and delivery alerts.
- [P1] Nurses can record whether they reached the patient or the care partner, and the playbook includes a care partner check-in step.

## Rollout: phases and tranches

Phases are what ships. Tranches are who gets it and when. Each tranche opens only when the one before passes its gate.

| Tranche      | Who gets it                                                                                                        | Product phase                                                                      | What a site needs to enter                                                                                                          | Gate to open the next tranche                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| T1 Pilot     | 2 U.S. Renal Care home programs (IRC as alternative). Settling In and At Risk, plus early warning for New Starters | Phase 1 (P0): ranked risk list, flag-to-action playbook, new-patient early warning | Data agreement and BAA, 12 months of exits to audit, nurse champion, escalation owner, nurse time baseline, back-tested model       | Gate 1 (see How value is proven)                                                                                                       |
| T2 Prove     | The chain's other home programs, in random batches. Same patients as T1                                            | Phase 1 chain-wide. Phase 2 (P1) at the 2 pilot programs only                      | Gate 1 passed, covered by the data agreement, nurses trained, champion named, exit coding and baseline started, shadow scoring live | Gate 2 (see How value is proven)                                                                                                       |
| T3 Replicate | Second mid-size chain (IRC, Satellite as backup), with value-based payers for At Risk. Adds Stable patients        | Phases 1 and 2 at the new chain. Phase 3 (P2) tested at the first chain            | T2 passed, data agreement and BAA, T2 readiness check, anti-kickback review for visits, onboarding team ready                       | New chain matches the first chain's results, onboarding hits a time and cost target, one value-based payer signs, pooled dropout falls |
| T4 Scale     | Independent and hospital home programs. All patients                                                               | Phases 1 to 3, the full engine                                                     | T3 passed, on Sharesource, standard terms signed, standard training and self-check done                                             | No next tranche. Keep scaling while programs stay active at 12 months and cost stays below revenue kept                                |

- Phase 1 spreads across the first chain after Gate 1, while Phase 2 stays at the 2 pilot programs until Gate 2, so T2 can compare about 1,250 patients per arm with waiting programs (Checkpoint 5, p. 19). That is too few to test dropout in a year, so that test moves to T3.

## Decisions made after this draft

- The prototype shows the **full product by default**. Release phases appear only when the presenter turns on phase labels, or switches to "v1 pilot only".
- **One platform, fake sign-in, role-based routing** for every role, rather than separate apps.
- Microsoft systems in scope per Davin's architecture review (Nov 4): Fabric (mirroring Snowflake, so v1 stays on AWS), Entra, Purview, Power BI, Teams, Copilot Studio, Dynamics 365 for nurse tasks (Phase 1) and Azure ML for the risk scoring model, with Dynamics 365 Field Service in Phase 2. Confirm in `docs/architecture.md`.
- Day-5 escalations go to the clinic manager. Nurse actions (call outcomes, "not at risk" dismissals, coded exit reasons) flow back to the data layer.

## Appendix

### Top product and launch risks

- Nurses ignore the flags. Cap flags per nurse, show the reasons, and track dismissals and 5-day contact.
- Flags are no better than today's alerts. Back-test against Sharesource rules before go-live.
- The engine adds work. Follow-up takes about 4% of a nurse's week (14% heavy), and the EHR summary (P1) removes double entry.
- Vantive won't commit during its separation. Ask only for a read-only data mirror under a short agreement.
- The pilot chain prefers its own tools. Lead with nightly Sharesource data and Vantive funding.
- A message reads as a clinical claim, or the engine is a regulated device. Stay inside decision support; Vantive regulatory confirms classification.

### Open questions for interviews and Vantive

- U.S. Renal Care nurses per program, minutes per call and visit, share done by phone.
- Who owns overdue follow-ups today.
- Vantive's margin per patient, whether Pinpoint covers travel orders, and whether the Travel Club already sizes travel quantities.
- U.S. Renal Care alert counts, past exit reasons, and consent to shadow-score.
- Whether the ~50K connected patients is a US or a global figure.

### Links

- Miro board (journeys, bottlenecks, fixes, swimlanes, phases, value driver trees, wireframes and all sources): https://miro.com/app/board/uXjVETcmbTk=/
- Checkpoint 5 deck: Modernize Joint Product Concepts, including the assumption register on p. 24.
