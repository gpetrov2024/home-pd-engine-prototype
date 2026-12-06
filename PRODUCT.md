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

The patient app (MyPD) speaks to patients and care partners, usually on a
phone at home and often while they are managing treatment or supplies. It
should sound like a kind nurse who knows them: warm, calm and plain. The tone
follows Vantive's patient pages, not its mission pages (see the Explorations
page in the [Figma file](https://www.figma.com/design/y61sNYMM0WAb0iykPYqgVG/ACG-x-MSFT-x-Vantive-Prototype)).

**Tone**

- **Warm and calm.** Sound like a person, not a system or a warning light. No
  exclamation marks, no alarm words and no capital letters for emphasis.
- **Plain and short.** Write at roughly a 6th to 8th grade reading level:
  short sentences, one idea per sentence, everyday words. Explain a medical
  term the first time it appears on a screen, for example "your cycler (the
  machine that does your dialysis at night)".
- **No blame.** Say what happened, not what the patient did wrong. Skipped or
  short treatments are common while people build a routine, and the app says
  so.
- **Encouraging, not cheerleading.** Notice steady progress, for example "7
  nights in a row", without over-the-top praise or guilt.
- **Personal.** Talk to the patient as "you". The care partner view uses the
  patient's first name, for example "Maria's last 3 treatments ended early."
- **Gentle, like Vantive's patient pages.** Borrow their "you may be able to"
  wording and their focus on everyday life: time, travel and peace of mind.
  Leave out mission words such as "empower" and "journey".

**Skipped or short treatments**

1. Say what happened, using the patient's own simulated data.
2. Say that it's common.
3. Offer help from the care team.

For example: "Your last 3 treatments ended early. That can happen while you're
getting used to things. Your nurse may call to see how it's going."

**Errors and delays**

1. Say what happened, in plain words.
2. Say what is safe or not affected.
3. Say what to do next, and who to call if it doesn't work.

Never show error codes, and never suggest the patient caused the error.

**Suggestions**

- Every recommendation is a suggestion: "Suggested next step", "You might…"
  or "Your care team suggests…".
- Anything medical becomes a conversation with the care team: "Talk with your
  nurse about…". The app never gives medical advice itself.
- Patients see what happened and what help is coming, not risk labels or
  scores. "High risk" and similar labels belong on the clinic screens.

**Words we always use and never use**

| Always use                                               | Never use                                                   |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| "Treatment", "skipped", "ended early"                    | "Non-compliant", "failed", "missed" in a blaming sense      |
| "Your care team", "your nurse"                           | "The system", "the engine", "AI", "algorithm"               |
| "Suggested next step", "you might", "you may be able to" | "You must", "required", "warning", "alert", "urgent"        |
| "Supplies", "order", "delivery"                          | Unexplained terms such as "UF", "Rx", "peritonitis"         |
| "On track"                                               | "High risk", risk scores or percentages                     |
| "Simulated" for any Vantive or Microsoft connection      | "Empower", "journey", "guaranteed", promises about outcomes |

**Before and after**

| Before                                                                                 | After                                                                                                                                               |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Warning: You did not complete 3 treatments. Non-adherence may lead to complications." | "Your last 3 treatments ended early. That can happen while you're getting used to things. Your nurse may call to see how it's going."               |
| "Error 503: Order failed."                                                             | "Your order wasn't sent yet. Your current supplies aren't affected. Please try again in a few minutes. If it still doesn't work, call your clinic." |
| Care partner view: "Patient Maria G. flagged high risk."                               | "Maria's last few treatments ended early. Her nurse may reach out this week. If you have questions, you can contact her care team."                 |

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

Two screens share this voice, and each has a different reader:

- **The Vantive console** speaks to a Vantive supply and travel specialist,
  T. Tharitimanont, at a desk during the working day. The specialist checks
  incoming reorders and travel orders, sends them, and follows each delivery.
- **The "under the hood" view** speaks to the presenter and, through the
  presenter, to the audience in the meeting, often a Microsoft or Vantive
  leader seeing the product for the first time. It shows which system does
  each step as data moves through the prototype.

Both follow the "practical words on staff screens" note on the Explorations
page in the [Figma file](https://www.figma.com/design/y61sNYMM0WAb0iykPYqgVG/ACG-x-MSFT-x-Vantive-Prototype):
everyday work words, no mission slogans and no promises.

**Tone**

- **Practical and exact.** Say what arrived, what it needs and when it's due.
  Use whole words and real units, for example "36 solution bags (5 L)", not
  "SKU 5L-DX x 36".
- **Calm, even when something is late or fails.** No exclamation marks, no
  capital letters for emphasis and no alarm words. Status is a fact, not a
  warning.
- **The useful fact first.** Patient, what they need, then when and where it
  goes. Order numbers and system names come after, in smaller text.
- **Plain enough to read aloud.** The presenter reads under the hood lines to
  a room, so each line is one short sentence a non-technical leader follows on
  first hearing.
- **Honest about what's simulated.** Every Vantive and Microsoft system is
  named and marked "(simulated)". The screens never suggest a real connection.

**Vantive console: orders and deliveries**

- Name each order by its patient and kind: "Reorder for Jamal R.", "Travel
  order for Maria G.". Use the persona names exactly as written in
  [docs/personas.md](docs/personas.md).
- Use the same status words everywhere, in this order: **Placed**,
  **Confirmed**, **Shipped**, **Out for delivery**, **Delivered**. For trips,
  add **Waiting for nurse approval** and **Approved** before the order is sent.
- Write dates as "Tue, Mar 3" and delivery windows as "Tue, Mar 3, morning
  (8 AM to 12 PM)". Never use only a date code or a time zone abbreviation.
- Give every quantity with its unit and plain item name.
- A pre-filled order is a suggestion that the specialist checks: "Suggested
  quantity, based on Maria's prescription and recent use. Check before
  sending." The specialist confirms and sends. The screen never sends on its
  own.
- Show only what the order needs: the patient's name, items, delivery window,
  delivery address and the trip dates. Risk levels, scores and treatment
  reasons belong on the clinic screens, not the console.
- For a problem, say what happened, what is safe, then what to do next. Never
  show error codes, and never blame the patient, the nurse or another team.

**Under the hood: explaining the simulated systems**

- Write each step in the same pattern: **the system, what it did, for whom.**
  For example: "Azure ML (simulated) scored Maria G. as high risk, with 3
  reasons." Past tense, one sentence per step.
- Put the technical name, such as the event `flag.raised`, in smaller
  monospace text under the plain line. It is there for questions, not for
  reading aloud.
- To explain a system the first time it appears, say what the real system
  would do, then what the prototype does instead: "In the product, Sharesource
  sends each night's cycler data. Here, a simulated version sends made-up data
  for the demo patients."
- The engine **scores** and **flags**. It doesn't predict, forecast or decide.
  Every flag ends with a person: "The nurse decides what to do next."
- Name demo controls with a verb for what happens: **Move forward one night**,
  **Run scenario**, **Reset demo**, **Show phase labels**. Phase labels read
  **v1 pilot**, **Phase 2** and **Phase 3**.
- Never state a result the prototype can't show, such as time saved, patients
  kept on PD or percentages. The view shows how the product works, not what it
  achieves.

**Suggestions**

- Every recommendation is a suggestion: "Suggested quantity", "Suggested
  delivery window", "Suggested next step". The specialist or the nurse makes
  the decision.
- Under the hood describes suggestions as suggestions too: "The engine
  suggested a call. J. Alvarez logged the outcome."

**Words we always use and never use**

| Always use                                                        | Never use                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| "Reorder", "travel order", "delivery window", "delivery address"  | Internal codes on their own, such as "SKU 5L-DX" or "TRVL-0042"        |
| "Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered" | "Pending", "processing", "in transit" or other status words            |
| "Suggested quantity", "check before sending"                      | "Auto-sent", "required", "must", "urgent", "warning"                   |
| "(simulated)" after every Vantive and Microsoft system name       | "Mock", "fake", "dummy", "test data", "live", "real-time"              |
| "Scored", "flagged", "sent to", "received from"                   | "Predicts", "forecast", "AI decided", "the algorithm knows"            |
| "The nurse decides", "the specialist confirms"                    | "Empower", "seamless", "revolutionary", "guaranteed", outcome promises |
| Persona names exactly as in docs/personas.md                      | Risk levels, scores or "non-compliant" on the console                  |

**Before and after**

| Before                                                     | After                                                                                                                                                                                    |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Console: "TRVL-0042 PENDING. SKU 5L-DX x 36."              | "Travel order for Maria G. Waiting for nurse approval. 36 solution bags (5 L), to her trip address by Fri, Jun 12. Suggested quantity, based on her prescription. Check before sending." |
| Console: "Error 500: JDE sync failed."                     | "This order wasn't sent to JD Edwards (simulated). It's saved here and nothing was lost. Try sending it again in a few minutes."                                                         |
| Under the hood: "flag.raised { patientId: 'p-001' }"       | "Azure ML (simulated) flagged Maria G.: 3 short treatments, fluid removal down and drain alarms. A task with a 5-day clock went to J. Alvarez." Below, in small text: `flag.raised`      |
| Under the hood: "AI predicts Maria will drop off home PD." | "Maria G. was flagged from her recent cycler data. The nurse decides what to do next."                                                                                                   |
| Under the hood: "Live Sharesource feed connected."         | "Sharesource (simulated): made-up nightly cycler data for the demo patients. In the product, this data would come from each patient's cycler."                                           |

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

- Screens meet WCAG 2.2 AA. That covers the WCAG 2.1 AA level that US health
  care providers must meet under the HHS Section 504 rule (from May 2027 for
  organizations with 15 or more employees). Screens use semantic HTML, label
  every input and can be used with a keyboard alone.
- Risk is always shown with a text label as well as a color.
- Every control is at least 44px tall, so it can be tapped on a touch screen.
- Patient-facing text is written at roughly a 6th to 8th grade reading level.
