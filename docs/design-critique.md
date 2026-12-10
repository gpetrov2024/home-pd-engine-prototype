# Design critique, December 2026

A harsh pass over every screen, as the role that uses it, at 1440px and 390px,
in both themes. Each problem names what is wrong and what fixes it. The second
half maps every craft technique the brief asked for to the one place it lives
in the app, so the list doubles as a checklist.

## The verdict

The prototype is careful and accessible, and it looks like a careful,
accessible prototype. Staff screens read like documents, not tools: wide
white columns, one card per thought, nothing a nurse can scan in under three
seconds. MyPD is friendlier, but it crams a desktop idea (two tiles side by
side) onto a 390px phone and lets the tab bar sit on top of content. Motion
is almost absent, so nothing tells you what changed when you act.

## Clinic home (nurse, transitional care nurse)

- **It is not a dashboard.** One start card, four rows and a sage box. At
  1440px half the screen is empty. A nurse with seven calls can't see the
  shape of their day: how many are high risk, how far along the 5-day clock
  each one is, which nights went wrong.
- **"Your day" is three links pretending to be a summary.** "0 of 7 calls
  done today" is the most important number on the page and it is set at body
  size inside a pale box at the edge.
- **No way to find a patient.** The only route to anyone not in the top five
  is Today's calls and scrolling.
- **The start card wastes its weight.** It is the heaviest thing on screen but
  says "First on your list" in grey, then the name at section size. The name
  and the reason should carry it.
- **Rank numbers float.** "2, 3, 4, 5" in muted text with no column, so they
  read as noise rather than order.
- **Footnote fatigue.** "Risk comes from remote monitoring data (simulated)…"
  sits under every clinic page at meta size. Keep it, but once, in the same
  place.

## Clinic home (manager)

- **The manager's pilot counts are hidden.** The mock API already serves
  flags raised, contacted within 5 days, open, escalated, dismissed and exits,
  and none of it is on screen.

## Today's calls

- **Filter tabs jump.** The selected pill swaps background instantly; the eye
  has to re-find it.
- **Rows have no affordance.** The whole row is a link, but nothing says so
  until you hover, and then only a faint tint.
- **The 5-day clock column is four lines tall** ("Day 1 of 5", segments,
  "Not started") for one fact.
- **Opening a patient gives no sense of place.** The panel swaps content with
  no transition and no breadcrumb, so on a phone you lose where you came from.
- **Log call swaps the buttons for a form.** The button vanishes and a form
  appears somewhere below it. The eye loses the thing it just pressed.
- **Saving waits on the network.** "Saving…" sits for 300 to 800 ms (the mock
  latency) before anything changes, past the 400 ms Doherty threshold.
- **The confirmation appears without a beat.** A green strip pops in above the
  list, far from where the nurse clicked.
- **Hovering a row does nothing useful.** The panel's data only starts loading
  on click.

## New patients, Escalations, Messages, Trips

- **Empty states are a grey box at the top of a white page.** Optically they
  sit high and left, and they don't say what to do next.
- **New patients' progress bars** are plum, which means "press here".
- **Escalations** repeats the footnote and has no breadcrumb back to the
  patient.

## Vantive travel orders

- **Dense, which is right, but the list column truncates order lines** and
  the status column has no tabular figures, so dates wobble.
- **An unknown session role crashes the app** ("Something went wrong") instead
  of sending the person to sign in.

## Under the hood

- **Good bones.** The step list is clear. The chevrons between steps are the
  only motion cue and they don't move when the night advances.

## MyPD home (390px)

- **Two tiles side by side at 390px.** "J. Burnham sees your updates" wraps to
  three lines and "Send a message" to two. One column below 480px.
- **The tab bar covers content.** "On track" sits under it on first load, and
  without `viewport-fit=cover` the safe-area padding is always 0.
- **Chart labels collide.** "6h 20m" stacks onto two lines above each short
  bar and runs into the prescribed-time line.
- **Orphans everywhere.** "going." alone on the last line of the status card,
  "updates" alone in the care team tile.
- **The status card explains everything at once.** The reason, the
  reassurance and the call-to-action and a second paragraph, all open. The
  second paragraph can wait behind "Why am I seeing this?".
- **A floating chevron band** above the greeting is decoration that pushes the
  greeting down 40px.

## MyPD messages

- **Sending waits on the network** before the message appears.
- **Quick replies wrap into a tall stack** of pills, each a full row.
- **The send button never changes**, so there is no sign the message went.

## Sign-in

- **The brand panel takes half the screen at desktop** for one sentence, and
  pushes the accounts into a narrow column. Fine for a demo, but the accounts
  are the job.

## MyPD supplies and care team

- **Supplies is the strongest MyPD screen.** One number, a runway, the items.
  The item list could line up its counts in a column (tabular figures).
- **Care team** stacks two full-width outline buttons ("Call", "Message") of
  equal weight. Calling is the one the clinic wants; it should lead.

## MyPD trip and sharing

- **Trip:** the date fields are free text ("Type it any way"), which is kind,
  but the Next button sits under the tab bar on first load at 390px.
- **Sharing:** "Your care team's check" is one 60-word paragraph. The first
  sentence is enough; the rest belongs behind "How does this work?".

## The patient panel forms

- **Log call is seven choice groups in a row,** every one open at once. The
  form is honest but long; each group answered could collapse to its answer.

## Type, color and layout across the app

- **The type scale breaks the 4px grid.** Title 28/34 and display 32/38: 34
  and 38 are not on the grid, so baselines drift between columns.
- **No kerning or optical sizing declared**, no `text-wrap: pretty`, so ragged
  paragraphs end in single words.
- **Numbers are proportional in most places.** Counts, dates and days left
  wobble when they change.
- **Hex everywhere.** Hover and surface tints are separate hand-picked hex
  values instead of steps of one hue, and they drift in dark mode.
- **Layout shift.** The saved confirmation, error lines and the panel all push
  content down when they appear.

## Technique map

Each technique the brief asked for, and where it is in the app. "Global" means
it is set in `src/index.css` or a shared component and applies everywhere.

| Technique                 | Where                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kerning                   | Global: `font-kerning: normal` and `font-feature-settings: 'kern'` on `body`                                                                               |
| Tracking                  | Global type tokens: display and title -0.02em, meta +0.01em                                                                                                |
| Leading                   | Global type tokens, every line height on the 4px grid (patient body 16/24)                                                                                 |
| x-height                  | Global: `font-size-adjust: ex-height 0.526`, the measured x-height of Archivo (and Inter), so the fallback face matches it during a slow font load         |
| Baseline grid             | Type scale moved onto 4px: meta 13/20, title 28/36, display 32/40                                                                                          |
| Line length               | Global `.measure` (65ch) on running text; MyPD status copy                                                                                                 |
| Orphan                    | Global `text-wrap: pretty` on paragraphs and list items, `balance` on headings                                                                             |
| Tabular numbers           | Global on `table`, `time`, `data`, `[data-numeric]`; dashboard strip, clocks, counts                                                                       |
| OKLCH                     | Every token in `src/index.css` is `oklch()`, converted exactly from the brand hex (round-trip checked); shadows and the success pulse mix in OKLCH         |
| Optical centre            | `EmptyState` padding (more below than above); MyPD week ring number lifted 2px                                                                             |
| Visual weight             | Clinic dashboard: start card heaviest, status strip lighter, queue lightest                                                                                |
| Window                    | Viewport units: `dvh` for the shell, rail and MyPD frame heights, so mobile browser chrome never crops content                                             |
| Safe area                 | `viewport-fit=cover`; the demo banner pads with `env(safe-area-inset-top)` and MyPD's tab bar with `env(safe-area-inset-bottom)`                           |
| Touch target / hit area   | 44px minimum everywhere; `.hit-area` expands small links' hit box to 44px without moving them                                                              |
| Fitts's law               | Whole rows and status-strip cells are targets; MyPD's primary action is full width in thumb reach; tabs sit at the bottom edge                             |
| Hick's law                | One primary per view; the dashboard leads with one patient, not the full queue; secondary detail behind disclosure                                         |
| Doherty threshold         | Optimistic updates for Log call and MyPD messages; hover-intent prefetch so the patient panel is usually loaded before the click                           |
| Optimistic update         | Log call marks the row and the day's count done before the server answers and rolls back on error; MyPD messages appear at once as "sending…"              |
| Skeleton loader           | Clinic dashboard skeleton matches the loaded blocks; night squares and pilot counts have their own placeholders                                            |
| Layout shift              | Skeletons match size; `scrollbar-gutter: stable`; tabular numbers; one-line chart labels                                                                   |
| Debounce                  | "Find a patient" combobox filters 150ms after typing stops                                                                                                 |
| Combobox                  | "Find a patient" on the clinic dashboard, ARIA 1.2 combobox with listbox and arrow keys                                                                    |
| Hover intent              | Hovering a row for 120ms prefetches that patient's panel data                                                                                              |
| Breadcrumb                | Every clinic page: Clinic / Today's calls / Maria G., Clinic / New patients, and so on                                                                     |
| Affordance                | Rows and status-strip cells show a chevron that leans in on hover; disclosure carets turn                                                                  |
| Progressive disclosure    | "More reasons" on the start card; "Can't take a call?" on MyPD's status card                                                                               |
| Easing curve              | `--ease-brand` (out), `--ease-brand-in-out` and spring presets in `src/ui/motion.ts`                                                                       |
| Micro-interaction         | Button press scale, chevrons nudge, check pulse, filter indicator slide, send icon swap                                                                    |
| Stagger                   | Disclosure content (start card "More reasons", MyPD "Can't take a call?"), 40ms apart, only when opened                                                    |
| Mask reveal               | Disclosures open with a `clip-path` wipe, not a slide                                                                                                      |
| Crossfade icons with blur | `IconSwap`: MyPD send button (paper plane to check)                                                                                                        |
| Pulse to confirm success  | `SuccessPulse` on the Today's calls saved confirmation and on MyPD's "Sent to your care team"                                                              |
| Expand the same element   | Log call and Mark as not at risk grow into their forms in place (shared motion `layoutId`)                                                                 |
| Shared element transition | Patient name on the clinic home (start card, queue, finder) morphs into the patient panel heading (View Transitions); filter indicator slides (`layoutId`) |
| Origin-aware animation    | Popovers and menus scale from their trigger using Radix's transform origin                                                                                 |
| Interruptible animation   | All UI motion is CSS transitions or springs, so a second press reverses mid-flight                                                                         |
| Rubber band               | Horizontal chip rows (filters on phones, MyPD quick replies) stretch past the edge and spring back                                                         |
| Stage the focus           | When a form opens in the patient panel, the other sections step back to 85% opacity (still AA) and return on hover or focus                                |

## What this pass fixed, and what is still open

Fixed: the clinic home is now a dashboard (status strip, start card, queue
table with each patient's last 7 nights, 5-day clock chart, overnight flags,
patient finder); the manager sees the pilot's own counts; Today's calls has a
breadcrumb, a sliding filter, hover-intent prefetch, an expanding Log call
form and an optimistic save; MyPD home is one column on phones with
progressive disclosure on the status card; MyPD messages send optimistically;
the chart label collision; New patients' progress bars are chart colors, not
plum; an unknown saved role signs out instead of crashing.

Still open:

- Empty states on Messages and Trips still don't offer a next step.
- Vantive travel orders: tabular dates and untruncated order lines.
- Under the hood: the step chevrons could move when the night advances.
- Mark as not at risk is not optimistic (the row leaves the list, which would
  close the form before an error could show in it).
- No axe spec yet runs with the Log call form open, so the staged (85%)
  sections are checked by hand only.
- View transitions were checked in Chromium only, and the safe area wasn't
  checked on a notched device.
