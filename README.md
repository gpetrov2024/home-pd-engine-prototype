# Home PD Retention Engine: clickable prototype

This repository holds a working prototype of the Home PD Retention Engine, a
joint product concept from Atlas Consulting Group, Microsoft and Vantive. The
prototype is a single web app with a simulated sign-in. After signing in, each
role is taken to its own part of the app. The roles are patient, care partner,
clinic PD nurse, clinic manager, transitional care, Vantive supply and travel,
and presenter.

All data in the prototype is simulated. The app does not connect to
Sharesource, to any Microsoft service or to real patient records. Mock APIs
return made-up data in place of each of those systems.

## Where to start

| Your situation                                          | What to read                                                                                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| You are new to the repository                           | Read this file first, then [CONTRIBUTING.md](CONTRIBUTING.md), which explains the step-by-step workflow for making and submitting changes.     |
| You are using an AI coding agent, such as Claude Code   | Codex, Cursor and Copilot load [AGENTS.md](AGENTS.md), and Claude Code loads it through CLAUDE.md. Read it yourself once to learn the rules.   |
| You are working on visual design                        | Read [DESIGN.md](DESIGN.md), which will list the colors, typography and component rules once the team has agreed on them.                      |
| You are writing screen text or making product decisions | Read [PRODUCT.md](PRODUCT.md), which describes who the product is for, the honesty rules every screen follows and the voice for each audience. |
| You are building a screen                               | Read `docs/PRD.md`, `docs/personas.md` and `docs/trace.md`, then the README in your area's folder under `src/features/<area>/`.                |

## Running the app on your computer

You need [Node 22 or later](https://nodejs.org) and pnpm. To install pnpm, run
`npm install -g pnpm` once.

```bash
pnpm install
pnpm dev          # starts the app at http://localhost:5173
```

Before you push any changes, run the full check. It runs the type checker, the
linter, the formatting check and the unit tests, and it must pass before a pull
request can be merged.

```bash
pnpm check
```

## Who is assigned to which part of the code

Each person is assigned a set of folders and only edits files inside them. This keeps
people from changing the same files at the same time, which is what causes
merge conflicts.

| Area                                                                                       | Folders                                                                                                  | Assigned to |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ----------- |
| Clinic workspace (nurse, manager and transitional care screens)                            | `src/features/clinic`, `src/routes/clinic`                                                               | Theo        |
| MyPD patient app (patient and care partner screens), demo personas and all patient wording | `src/features/patient`, `src/routes/patient`, `src/mocks/seed`, `docs/personas.md`                       | Dylan       |
| Engine, mock APIs, simulation, Vantive console and the "under the hood" presenter view     | `src/engine`, `src/mocks`, `src/features/vantive`, `src/features/under-the-hood`, `docs/architecture.md` | Davin       |
| Platform: app shell, sign-in, shared types, shared UI components, theme and tooling        | `src/app`, `src/contracts`, `src/ui`, `src/index.css`, config files, `DESIGN.md`                         | Grace       |

Grace reviews and approves every pull request before it is merged.

## How the app is organized

```
src/
  app/          App shell, simulated sign-in, role checks and module registry (platform)
  contracts/    Shared TypeScript types: roles, module manifest, domain data and events (platform and engine)
  engine/       Event bus, simulation clock and scoring (engine)
  mocks/        Mock API setup, shared handlers and seeded demo data (engine and Dylan)
  features/     One folder per area, with one subfolder per module (each assigned person)
  routes/       Short route files that connect each URL to a screen in features/
  ui/           Shared shadcn/ui components (platform)
docs/           PRD, personas, journeys, architecture, trace table, demo script and decision log
e2e/            Playwright end-to-end tests
```

Some things are set up automatically, so nobody needs to edit a shared list
when adding a screen:

- To add a route, create a file under `src/routes/<area>/`. The route tree is
  generated from these files, and the generated file is not stored in git.
- To add a screen to the navigation, add a `manifest.ts` file to your module
  folder.
- To add mock API endpoints, add a `handlers.ts` file to your module folder.

## Technology used

The app is built with Vite, React and TypeScript in strict mode. Routing uses
TanStack Router with file-based routes, and data fetching uses TanStack Query.
Tables use TanStack Table, styling uses Tailwind CSS and shadcn/ui, charts use
Recharts, icons use Lucide, animation uses Motion and local state uses Zustand.
Mock APIs run on MSW, demo data is generated with Faker and checked with Zod.
Tests run on Vitest and on Playwright with axe accessibility checks. Code is
linted with oxlint and formatted with Prettier. GitHub Actions runs the checks
on every pull request, and Vercel hosts the preview builds. All of these tools
are free.

## Links

- Miro board with the user journeys, swimlanes and wireframes: https://miro.com/app/board/uXjVETcmbTk=/
- Live preview of the `main` branch: https://home-pd-engine-prototype.vercel.app
- Figma file with the hero screens: https://www.figma.com/design/y61sNYMM0WAb0iykPYqgVG/ACG-x-MSFT-x-Vantive-Prototype
