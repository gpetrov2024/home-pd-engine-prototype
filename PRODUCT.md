# Product

This file describes who the prototype is for, what it does and how it should
sound. Claude Code and other design tools read it before any design work. DESIGN.md covers how the product looks, and this file covers who
it serves and how it speaks.

This file summarizes and links to the documents where each fact is maintained,
instead of copying them. When a summary here and its source disagree, update
this file to match the source.

| Section                                   | Assigned to | Where the details are maintained                                                         |
| ----------------------------------------- | ----------- | ---------------------------------------------------------------------------------------- |
| Structure of this file                    | Grace       | This file                                                                                |
| Users, purpose and capabilities           | Theo        | [docs/PRD.md](docs/PRD.md)                                                               |
| Demo personas                             | Dylan       | [docs/personas.md](docs/personas.md)                                                     |
| Patient voice                             | Dylan       | This file, under Brand Commitments                                                       |
| Clinician voice                           | Theo        | This file, under Brand Commitments                                                       |
| Vantive console and presenter view voice  | Davin       | This file, under Brand Commitments                                                       |
| Honesty rules and accessibility standards | Grace       | This file and [AGENTS.md](AGENTS.md), the rules for AI coding agents such as Claude Code |

## Platform

web

## Users

The prototype serves several roles, and each one signs in to its own part of
the app. The full user stories and their priority order are in
[docs/PRD.md](docs/PRD.md), under "Target use cases".

- Home PD nurses who manage a caseload of patients and need to know each
  morning who is drifting and what to do next.
- Clinic managers who receive tasks that are still open after five days.
- Transitional care nurses who support high-risk new patients.
- New home PD patients in their first 90 days, often with a care partner, who
  are building a treatment routine and managing their supplies.
- Established patients who are planning a trip and need their supplies to
  arrive.
- Vantive supply and travel specialists who receive reorders and travel
  orders.
- Presenters who demonstrate the prototype and control the simulated data.

Every person, clinic and situation shown in the prototype comes from the
fictional cast in [docs/personas.md](docs/personas.md).

## Product Purpose

The Home PD Retention Engine helps keep more patients on peritoneal dialysis at
home. It spots patients who are starting to drift away from their treatment and
makes sure someone on their care team acts within days. The full problem
statement, goals and non-goals are in [docs/PRD.md](docs/PRD.md).

This repository is a clickable prototype of that product. Its purpose is to
show the full product to stakeholders in a way that looks and works like a real
application, while using only simulated data.

## Positioning

The engine works from data that Vantive already collects from home dialysis
machines. It ranks patients by risk with the reasons for each flag, turns each
flag into a task with a five-day deadline, and later connects supplies, visits
and travel to the same data. The landscape of existing tools it builds on is
described in [docs/PRD.md](docs/PRD.md), under "Landscape".

## Operating Context

- Patients mostly use the app on a phone at home, often while managing
  treatment and supplies.
- Nurses, clinic managers and Vantive specialists mostly use it on a desktop
  during their working day.
- Presenters use it in meetings and demonstrations, switching between roles.
- Every screen must still work on any screen size, from a small phone to a
  large desktop.

## Capabilities and Constraints

- The capabilities and their release phases are listed in
  [docs/PRD.md](docs/PRD.md), under "Requirements".
- All data and integrations are simulated. The prototype does not connect to
  Sharesource, to any Microsoft service or to real patient records.
- The product suggests next steps, and the nurse and nephrologist make every
  clinical decision.
- The prototype shows the full product by default. Release phase labels and a
  "v1 pilot only" view are options for the presenter.
- The prototype does not show forecasts or predictions built on the simulated
  data.

## Brand Commitments

### Honesty rules (all screens)

- Every screen keeps the "Demo environment" banner, and every Microsoft or
  Vantive integration is labeled as simulated.
- Every recommendation is worded as a suggestion, for example "Suggested next
  step", because the care team makes the decision.
- Screens do not show statistics, outcomes or claims from research, such as
  effectiveness percentages. They show only the patient's own simulated data.
- Only the fictional people and clinic in [docs/personas.md](docs/personas.md)
  appear. No real patients, clinics, chains or staff names are used.

### Patient voice (assigned to Dylan)

_Prompt for Dylan: describe how the patient app (MyPD) speaks to patients and
care partners. Cover the overall tone, for example calm and encouraging, words
to always use and never use, how to talk about missed treatments without
blame, and how to explain errors and delays. The reading level is already set
at roughly 6th to 8th grade. Replace this prompt with your rules._

### Clinician voice (assigned to Theo)

The clinic screens speak to home PD nurses, clinic managers and transitional
care nurses in the middle of a busy working day. They should read like a good
handoff from a colleague: the fact first, then the reason, then a suggested
next step. The engine points things out and suggests, and the nurse and
nephrologist decide.

**Tone**

- **Precise and brief.** Lead with the fact. Fragments are fine in rows,
  labels and lists, for example "3 short treatments in 7 days".
- **Calm and neutral.** Risk is information, not an alarm. No exclamation
  marks, no "Urgent!", and no capital letters for emphasis.
- **Respectful of clinical judgment.** The app never tells a nurse what to do.
  It offers a suggested next step and makes it easy to choose another one.
- **Practical, not promotional.** Vantive's public site uses mission language
  ("extending lives", "empower"). That belongs in a pitch, not on a working
  screen. Clinic screens borrow Vantive's practical register instead: care
  teams, treatment data, time saved.

**Clinical terms and abbreviations**

- Fine to use without explanation: PD, APD, HD, Rx, EHR, cycler, exit site,
  peritonitis, nephrologist, transitional care.
- Spell out anything else on first use on a screen, then abbreviate.
- Say "fluid removal", not "UF", so every screen uses the same term.
- Name external systems plainly and mark them as simulated, for example
  "Sharesource (simulated)" and "PD Telecare (simulated)".
- Say "remote monitoring", and use it the same way everywhere.
- Don't show engine internals: no score numbers, probabilities or model names.
  Risk is "High risk", "Medium risk" or "On track", always as text as well as
  color.

**Risk reasons**

- Each reason is a specific fact from the patient's own simulated cycler data,
  with a count and a time window: "3 short treatments in the last 7 days",
  "Fluid removal down 20% over 2 weeks", "Drain alarms: 9 this week, 2 last
  week".
- Put the strongest reason first. Show at most three reasons on a row, and the
  full list in the patient view.
- Describe what the data shows, not the patient's character or motives: "2
  skipped treatments", never "non-compliant" or "refused".
- For new patients, give the day count: "Day 27 of 90".
- No predictions ("likely to transfer") and no research figures, in line with
  the honesty rules above.

**Suggestions**

- Every recommendation is labeled "Suggested next step", followed by an
  action: "Suggested next step: Call to check on the treatment routine". In a
  table, the column header carries the label once, and each row shows only the
  action.
- Use "suggested", "consider" and "may help". Never "must", "required" or "Do
  now".
- Phone first, following the playbook: a call comes before retraining, a
  prescription review or a referral.
- Anything clinical is framed as a review with the right person: "Consider a
  prescription review with the nephrologist", never "Change Rx".
- Give the nurse a neutral way to disagree: "Mark as not at risk", with no
  guilt and no extra warning.

**Deadlines and escalations**

- State the 5-day clock plainly: "Day 3 of 5", "2 days left", "Due Thursday".
  Past day 5, count the days over: "1 day overdue", "3 days overdue".
- Escalations say what happened, not who failed: "1 day overdue. Sent to the
  clinic manager." The manager's screens count and group ("4 tasks overdue"),
  and never rank nurses.
- Transitional care screens add what that team plans around: the week since
  the patient started at home and the next delivery date.

**Words we always use and never use**

| Always use                             | Never use                                         |
| -------------------------------------- | ------------------------------------------------- |
| The patient's name, or "patient"       | "Case", "noncompliant", "non-adherent", "refused" |
| "Skipped treatment", "short treatment" | "Failed", "missed" in a blaming sense             |
| "Suggested next step", "consider"      | "Must", "required", "the system has decided"      |
| "Flag", "task", "on track"             | "Drifting" or "at risk of dropout" as a row label |
| "Care team", "clinic manager"          | "Urgent", "critical" (unless clinically exact)    |
| "Remote monitoring", "simulated"       | "AI-powered", "empower", "will prevent dropout"   |

**Before and after**

| Before                                                          | After                                                                                                                                           |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| "ALERT: Maria G. is non-compliant and at high risk of dropout." | "High risk · Maria G. · Day 21 of 90 · 3 short treatments in 7 days · Fluid removal down 20% vs. her first 2 weeks · Drain alarms: 4 this week" |
| "Change Robert K.'s prescription now."                          | "Suggested next step: Call Robert K. about 2 skipped treatments. Consider a prescription review with the nephrologist."                         |
| "J. Alvarez missed the deadline for Tom L. Task escalated."     | "Tom L.: 1 day overdue. Sent to the clinic manager."                                                                                            |

### Vantive console and presenter view voice (assigned to Davin)

_Prompt for Davin: describe how the Vantive specialist console and the "under
the hood" presenter view speak to their users. Cover the overall tone, the
terms used for orders and deliveries, and how simulated systems are explained
during a demo. Replace this prompt with your rules._

## Evidence on Hand

- The product requirements are in [docs/PRD.md](docs/PRD.md), and the user
  journeys and wireframes are on the
  [Miro board](https://miro.com/app/board/uXjVETcmbTk=/).
- The hero screens are in the
  [Figma file](https://www.figma.com/design/y61sNYMM0WAb0iykPYqgVG/ACG-x-MSFT-x-Vantive-Prototype).
- There are no real testimonials, customer quotes, outcome data or partner
  logos to use. Do not invent any.

## Product Principles

1. Help arrives before the patient slips. Every screen should make it easier
   to notice drift early and act within days.
2. The engine suggests, and people decide. Recommendations support the care
   team's judgment and never replace it.
3. Less searching, not more work. Nurses should see who needs attention and
   why without hunting across systems.
4. Honest by design. The prototype is clearly a demonstration and never
   presents simulated data as real.

## Accessibility & Inclusion

- Screens meet WCAG AA contrast, use semantic HTML, label every input and can
  be used with a keyboard alone.
- Risk is always shown with a text label as well as a color.
- Every control is at least 44px tall, so it can be tapped on a touch screen.
- Patient-facing text is written at roughly a 6th to 8th grade reading level.
