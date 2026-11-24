# Decision log (owner: Grace)

Short record of product, design and technical decisions, so nobody re-argues
them and new joiners know why things are the way they are.

| Date       | Decision                                                                                         | Why                                                                                              | Decided by |
| ---------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------- |
| 2026-11-24 | One platform with a fake sign-in that routes each role to its own experience                     | Feels like one product. Mirrors how real role-based access works.                                | Grace      |
| 2026-11-24 | Show the full product by default. Phase labels and a "v1 pilot only" view are presenter options. | A prototype shows the whole vision, while staying consistent with the pilot plan and value case. | Grace      |
| 2026-11-24 | DESIGN.md is the design source of truth. Figma is for exploring hero screens.                    | The code follows DESIGN.md, and every Claude Code session reads it.                              | Grace      |
| 2026-11-24 | All data and integrations are simulated (MSW mock APIs, seeded Faker data)                       | No real Sharesource or Microsoft access. Must still feel real.                                   | Grace      |
| 2026-11-24 | No Monte Carlo or forecasts inside the product                                                   | Would read as a prediction built on mock inputs                                                  | Grace      |
