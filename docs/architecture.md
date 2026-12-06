# Simulated architecture (owner: Davin)

What each real system would do, and how the prototype simulates it. This drives
the mock APIs (`src/mocks`), the event bus and the "Under the hood" view.

Status: **confirmed** against the Workstream 5 architecture and feasibility
slides (Product Definition Deck, slides 19 to 21). The core idea is mirroring,
not migrating: Sharesource stays on AWS and Snowflake, Fabric mirrors the data
read-only, and every module reads from that one data layer. Moving Sharesource's
back end to Azure is an optional later wave and is not shown in the prototype.

Every mock endpoint lives under `/api/<system>/...` and waits 300 to 800 ms
before it answers, so loading layouts show. Every simulated system carries a
"Simulated" tag in the app. "Not built" means the system appears only as a
labeled box in the under the hood view.

## Systems

| Real system                         | Owner company       | Role in the product                                                                                                         | Phase        | Simulated as (endpoint / event)                                                                                                                                                                                              | Confirmed          |
| ----------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Sharesource (cycler data)           | Vantive             | Source of nightly treatment data and prescriptions                                                                          | v1           | `GET /api/sharesource/patients/:id/nights` from seed data. Each simulated night publishes `night.recorded`                                                                                                                   | ☑                  |
| Snowflake → Microsoft Fabric mirror | Vantive / Microsoft | Read-only mirror into OneLake, with a live care zone and a de-identified zone. OneLake shortcuts to S3 are the backup route | v1           | `GET /api/fabric/patients` (ranked list) and `/api/fabric/patients/:id`. Outcomes and exits written back with `POST /api/fabric/outcomes` and `/api/fabric/exits`                                                            | ☑                  |
| Risk model (Azure ML)               | Microsoft           | Nightly score with the top 3 reasons, no forecasts                                                                          | v1           | Scoring rules in `src/engine/scoring.ts`, run on each simulated night. Publishes `score.computed` and `flag.raised`                                                                                                          | ☑                  |
| Dynamics 365 / Power Apps nurse app | Microsoft           | Ranked risk list, tasks and the 5-day clock for clinic nurses                                                               | v1           | The clinic area (`src/features/clinic`), reading `GET /api/dynamics/tasks`, `/tasks/:id` and `/escalations`                                                                                                                  | ☑                  |
| Teams                               | Microsoft           | Morning flag notification to the nurse                                                                                      | v1           | A notice card in the clinic area from `GET /api/teams/notices`, one per `flag.raised`                                                                                                                                        | ☑                  |
| Azure Communication Services        | Microsoft           | Messages between MyPD and the nurse, and a text saying a message is waiting. Never feeds the risk model                     | Phase 2      | `GET /api/acs/threads` (inbox), `/unread`, `/threads/:patientId`, `POST …/messages` and `…/read`, `PUT …/preference` (`src/mocks/handlers/acs.ts`). Publishes `message.sent`, `message.read` and `contactPreference.changed` | ☐ Davin to confirm |
| Power BI                            | Microsoft           | Pilot KPIs for the clinic manager, and the health of the mirror                                                             | v1           | `GET /api/powerbi/kpis`, counted from tasks and outcomes in the simulation (built only if time allows)                                                                                                                       | ☑                  |
| Entra ID / Purview                  | Microsoft           | Entra gives access by role. Purview tracks consent and de-identification                                                    | v1           | Entra is the fake sign-in and role routing (`src/app`). Purview is the consent record: `consent.withdrawn` stops the engine scoring a patient                                                                                | ☑                  |
| MyPD (patient app)                  | Vantive             | Patient and care partner channel. Needs a login fix in Phase 2                                                              | Phase 2      | The patient area (`src/features/patient`)                                                                                                                                                                                    | ☑                  |
| JD Edwards (orders)                 | Vantive             | Supply orders, connected through the JDE Orchestrator API                                                                   | Phase 2      | `POST /api/jde/orders`, published as `reorder.confirmed`                                                                                                                                                                     | ☑                  |
| Pinpoint Delivery                   | Vantive             | Delivery tracking and delivery windows                                                                                      | Phase 2      | `GET /api/pinpoint/deliveries/:orderId`, which advances with the simulation clock and publishes `delivery.updated`                                                                                                           | ☑                  |
| Dynamics 365 Field Service          | Microsoft           | Transitional care visits for high-risk new patients, timed to deliveries                                                    | Phase 2      | `POST /api/field-service/referrals`, only if the transitional care referral screen is built                                                                                                                                  | ☑                  |
| Azure OpenAI                        | Microsoft           | Short nurse summaries, including the EHR summary of a resolved task                                                         | Phase 2      | Pre-written summary text from seed data, only if the EHR summary preview is built                                                                                                                                            | ☑                  |
| Clinic EHR                          | Clinic              | Receives the summary of each resolved task, linked clinic by clinic                                                         | Phase 2      | The EHR summary preview screen in the clinic area, only if built                                                                                                                                                             | ☑                  |
| Global Travel Club                  | Vantive             | Travel orders. The trip request is Phase 2, the full link is Phase 3                                                        | Phase 2 to 3 | `POST /api/travel-club/orders`, published as `trip.requested` with the pre-filled order                                                                                                                                      | ☑                  |
| Copilot Studio                      | Microsoft           | Trip assistant inside MyPD (Trip Planner)                                                                                   | Phase 2 to 3 | Not built                                                                                                                                                                                                                    | ☑                  |
| Azure Maps                          | Microsoft           | Trip readiness: distance and lead time to the destination                                                                   | Phase 3      | Not built, unless the trip readiness check is built                                                                                                                                                                          | ☑                  |
| CMS clinic directory                | CMS (public data)   | Dialysis clinics near a trip destination                                                                                    | Phase 3      | Not built, unless the trip readiness check is built                                                                                                                                                                          | ☑                  |
| Dragon Copilot                      | Microsoft           | Later channel for flags and visit notes in clinical tools                                                                   | Later        | Not built                                                                                                                                                                                                                    | ☑                  |

## Data flow (v1)

The nurse workflow is the whole v1 pilot. One simulated night runs this chain:

1. **Cycler data.** The presenter moves the clock forward one night. Each patient's
   night comes from Sharesource (`night.recorded`) and lands in the Fabric mirror.
2. **Nightly score.** The scoring rules give each patient a score and the top 3
   reasons, in clinical terms nurses recognize (short treatments, fluid removal
   down, drain alarms). New patients in their first 90 days get tighter
   thresholds. Flags are capped per nurse so the list stays workable.
3. **Flag and task.** A patient above the threshold is flagged (`flag.raised`). The
   flag becomes a task in the Dynamics 365 nurse app with a suggested next step
   and a 5-day clock, and the nurse gets a Teams notice.
4. **Call.** The nurse opens the task from the ranked list and calls the patient.
5. **Logged outcome.** The nurse logs what they did and closes the task
   (`task.closed`). If the task is still open at day 5, it goes to the clinic
   manager (`task.escalated`).
6. **Back to the model.** The outcome is written back to Fabric, where the model
   uses it as a label. Training uses the de-identified zone only.

**Write-back loop.** Three nurse actions flow back to the data layer so the model
learns: call outcomes, "not at risk" dismissals (both on `task.closed`) and coded
exit reasons when a patient leaves home PD (`patient.exited`). A prescription
change in Sharesource resets that patient's baseline (`prescription.changed`).

**Phase 2 on the same data.** Reorders go to JD Edwards and are tracked in
Pinpoint, trips go to the Global Travel Club, visits go to Field Service and
summaries go to the clinic EHR. All
of them read from the same Fabric data, so the pilot can start with the nurse
workflow and switch the rest on as each gate passes.

## Cross-module events

Names to add to `src/contracts/events.ts` through the data shapes issue (#14).
Payload fields are defined there.

| Event                       | Sent by                              | Listened to by                                     | What it means                                                                                          |
| --------------------------- | ------------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `sim.day.advanced`          | Under the hood (demo controls)       | Engine, every area                                 | The clock moved forward. The engine runs the nightly chain                                             |
| `night.recorded`            | Engine (simulated Sharesource)       | Engine (scoring), under the hood                   | One patient's treatment night arrived                                                                  |
| `score.computed`            | Engine (simulated Azure ML)          | Clinic, under the hood                             | A patient has a new score and reasons                                                                  |
| `flag.raised`               | Engine                               | Clinic (risk list, task, Teams notice), under hood | A patient crossed the threshold and has a new task                                                     |
| `task.escalated`            | Engine (day-5 check)                 | Clinic (manager escalations), under the hood       | A task is still open at day 5                                                                          |
| `task.closed`               | Clinic                               | Engine (write back to Fabric), under the hood      | The nurse logged an outcome, including "not at risk" dismissals                                        |
| `patient.exited`            | Clinic                               | Engine, under the hood                             | Coded exit reason (in-center, transplant, death). Scoring stops                                        |
| `prescription.changed`      | Clinic                               | Engine                                             | The patient's baseline resets                                                                          |
| `consent.withdrawn`         | Patient                              | Engine, clinic, under the hood                     | The patient's data stops flowing to the engine                                                         |
| `reorder.confirmed`         | Patient                              | Vantive console, under the hood                    | A one-tap reorder was sent to JD Edwards                                                               |
| `trip.requested`            | Patient                              | Vantive console, clinic, under the hood            | A pre-filled travel order went to the Travel Club for nurse approval                                   |
| `trip.approved`             | Clinic                               | Patient, Vantive console                           | The nurse approved the trip and the airline letter                                                     |
| `delivery.updated`          | Vantive console (simulated Pinpoint) | Patient, under the hood                            | An order was shipped or delivered                                                                      |
| `message.sent`              | Patient, clinic (simulated ACS)      | Clinic (inbox, risk list, panel), patient          | A patient, care partner or nurse sent a care message. Never closes a task (proposed, Davin to confirm) |
| `message.read`              | Clinic, patient                      | Clinic (unread marks), patient                     | Someone opened a thread, so its unread mark clears (proposed)                                          |
| `contactPreference.changed` | Patient                              | Clinic (inbox, panel)                              | The patient chose call, text or MyPD messages only (proposed)                                          |
| `demo.scenario`             | Under the hood (demo controls)       | Engine                                             | The presenter triggered a scenario (for example, jump Tom L. to day 5)                                 |
| `demo.reset`                | Under the hood (demo controls)       | Every area                                         | Clear all state and return to day 0                                                                    |
