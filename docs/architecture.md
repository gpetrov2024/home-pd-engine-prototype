# Simulated architecture (owner: Davin)

What each real system would do, and how the prototype simulates it. This drives
the mock APIs (`src/mocks`), the event bus and the "Under the hood" view.

Status: **template.** The system list below is from the Nov 4 architecture review
and needs Davin's confirmation against his final architecture.

| Real system                         | Owner company       | Role in the product               | Phase     | Simulated as (endpoint / event) | Confirmed |
| ----------------------------------- | ------------------- | --------------------------------- | --------- | ------------------------------- | --------- |
| Sharesource (cycler data)           | Vantive             | Source of nightly treatment data  | v1        | TODO                            | ☐         |
| Snowflake → Microsoft Fabric mirror | Vantive / Microsoft | Data layer, v1 stays on AWS       | v1        | TODO                            | ☐         |
| Risk model (Fabric / Azure ML)      | Microsoft           | Nightly score and reasons         | v1        | TODO                            | ☐         |
| Teams                               | Microsoft           | Morning flag notification         | v1        | TODO                            | ☐         |
| Power BI                            | Microsoft           | Manager KPI panel                 | v1        | TODO                            | ☐         |
| Entra / Purview                     | Microsoft           | Sign-in, consent, data governance | v1        | TODO                            | ☐         |
| JD Edwards (orders)                 | Vantive             | Supply orders                     | Phase 2   | TODO                            | ☐         |
| Pinpoint Delivery                   | Vantive             | Delivery tracking                 | Phase 2   | TODO                            | ☐         |
| Global Travel Club                  | Vantive             | Travel orders                     | Phase 2   | TODO                            | ☐         |
| Dynamics 365 Field Service          | Microsoft           | Transitional care visits          | Phase 2   | TODO                            | ☐         |
| Copilot Studio                      | Microsoft           | TODO (if used)                    | Phase 2/3 | TODO (scripted only)            | ☐         |

## Data flow (v1)

_Davin: describe the v1 chain (cycler data → nightly score → task with 5-day
clock → call → logged outcome → back to the model) and the write-back loop
(call outcomes, "not at risk" dismissals, coded exit reasons)._

## Cross-module events

_List each event in `src/contracts/events.ts`, who publishes it and who listens._
