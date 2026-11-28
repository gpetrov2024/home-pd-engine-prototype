# Decision log (assigned to Grace)

Short record of product, design and technical decisions, so nobody re-argues
them and new joiners know why things are the way they are.

| Date       | Decision                                                                                         | Why                                                                                              | Decided by |
| ---------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------- |
| 2026-11-24 | One platform with a fake sign-in that routes each role to its own experience                     | Feels like one product. Mirrors how real role-based access works.                                | Grace      |
| 2026-11-24 | Show the full product by default. Phase labels and a "v1 pilot only" view are presenter options. | A prototype shows the whole vision, while staying consistent with the pilot plan and value case. | Grace      |
| 2026-11-24 | Design rules are recorded in DESIGN.md, and Figma is used only to explore the hero screens.      | The code is built from DESIGN.md, and Claude Code reads that file at the start of every session. | Grace      |
| 2026-11-24 | All data and integrations are simulated (MSW mock APIs, seeded Faker data)                       | No real Sharesource or Microsoft access. Must still feel real.                                   | Grace      |
| 2026-11-24 | No Monte Carlo or forecasts inside the product                                                   | Would read as a prediction built on mock inputs                                                  | Grace      |
