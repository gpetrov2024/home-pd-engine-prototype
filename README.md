# Home PD Retention Engine: clickable prototype

Atlas Consulting Group x Microsoft x Vantive. A working prototype of the joint
product: one platform with a fake sign-in that routes each role (patient, care
partner, clinic PD nurse, clinic manager, transitional care, Vantive supply and
travel, presenter) to its own experience.

**Everything is simulated.** No real Sharesource, Microsoft or patient data is
used or connected. Mock APIs stand in for every system.

## Start here

| If you are…       | Read                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| New to the repo   | This file, then [CONTRIBUTING.md](CONTRIBUTING.md) (step-by-step git workflow)                        |
| Using Claude Code | [CLAUDE.md](CLAUDE.md) is loaded automatically. Read it once yourself too.                            |
| Designing         | [DESIGN.md](DESIGN.md) (the design source of truth, to be filled in)                                  |
| Building a screen | `docs/PRD.md`, `docs/personas.md`, `docs/trace.md`, then your area's README in `src/features/<area>/` |

## Run it locally

You need [Node 22+](https://nodejs.org) and pnpm (`npm install -g pnpm`).

```bash
pnpm install
pnpm dev          # opens http://localhost:5173
```

Before you push:

```bash
pnpm check        # typecheck + lint + formatting + unit tests
```

## Who owns what

| Area                                                                 | Folder                                                                                                   | Owner |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----- |
| Clinic workspace (nurse, manager, transitional care)                 | `src/features/clinic`, `src/routes/clinic`                                                               | Theo  |
| MyPD patient app (patient, care partner), personas, all patient copy | `src/features/patient`, `src/routes/patient`, `src/mocks/seed`, `docs/personas.md`                       | Dylan |
| Engine, mock APIs, simulation, Vantive console, under the hood       | `src/engine`, `src/mocks`, `src/features/vantive`, `src/features/under-the-hood`, `docs/architecture.md` | Davin |
| Platform: shell, sign-in, contracts, shared UI, theme, tooling       | `src/app`, `src/contracts`, `src/ui`, `src/index.css`, config files, `DESIGN.md`                         | Grace |

Ownership is enforced by `.github/CODEOWNERS`: a pull request that touches
someone else's folder needs their approval.

## How the app is put together

```
src/
  app/          Shell, fake sign-in session, role gate, module registry (platform)
  contracts/    Shared types: roles, module manifest, domain data, events (platform + engine)
  engine/       Event bus, simulation clock, scoring (engine)
  mocks/        Mock API setup, shared handlers, seeded data (engine + Dylan)
  features/     One folder per area, one subfolder per module (each owner)
  routes/       File-based routes. Thin files that connect a URL to a feature screen
  ui/           shadcn/ui components (platform)
docs/           PRD, personas, journeys, architecture, trace table, demo script, decisions
e2e/            Playwright end-to-end tests
```

Things that are **automatic**, so nobody edits a shared list:

- **Routes:** add a file under `src/routes/<area>/`. The route tree is generated and git-ignored.
- **Navigation:** add a `manifest.ts` in your module folder.
- **Mock APIs:** add a `handlers.ts` in your module folder.

## Stack

Vite, React, TypeScript (strict), TanStack Router (file-based), TanStack Query,
TanStack Table, Tailwind CSS, shadcn/ui, Recharts, Lucide, Motion, Zustand,
MSW (mock APIs), Faker (seeded data), Zod, Vitest, Playwright with axe, oxlint,
Prettier, GitHub Actions, Vercel. All free.

## Links

- Miro board (journeys, swimlanes, wireframes): https://miro.com/app/board/uXjVETcmbTk=/
- Live preview: _(add the Vercel URL once connected)_
- Figma hero screens: _(add link)_
