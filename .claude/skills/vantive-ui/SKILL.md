---
name: vantive-ui
description: Design direction for every screen in the Home PD prototype, in Figma or in code. Use before designing or building any screen, component or state, and when reviewing one. Covers Vantive-native buttons, type, spacing, surfaces, risk display, motion, copy and the list of AI-looking patterns to remove.
---

# Vantive UI: design direction for the Home PD prototype

DESIGN.md holds the tokens and wins on any conflict. This file is the judgment
on top of the tokens: how a screen should feel and what to check before calling
it done. The aim is a product that looks like a clinical team at a top
institution designed it, and like Vantive made it.

## 1. Start every screen from its one question

Before drawing, write the question the user opens the screen to answer, then
build the layout around the answer. Name the obvious default first ("the
default here is a stat-card dashboard"), and only keep it if a fact about this
user supports it.

| Screen              | The question                               | What that means for the layout                              |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------- |
| Clinic risk list    | Who needs a call from me today?            | A ranked queue, not a dashboard. Rank, name, why, next step |
| Patient home (MyPD) | Is there anything I need to do today?      | One calm status, then help that's coming, then supplies     |
| Vantive console     | Which order needs me now, and is it right? | A queue on the left, the selected order on the right        |
| Under the hood      | How did the engine get to that?            | A timeline of steps, each naming the system that did it     |
| Sign-in             | Who am I in this demo?                     | Two short steps: role, then account. No password            |

## 2. What makes it Vantive (taken from vantive.com's live CSS)

- **Pill means pressable.** Vantive's buttons are full pills. In this product
  the pill shape is reserved for buttons and nothing else: badges, chips,
  inputs, cards and tags use small radii. A user learns that anything round at
  the ends can be pressed.
- **Plum fill, cream label.** Primary buttons are plum `#72256b` with cream
  `#fffaeb` text (not white; `primary-foreground` is cream in the light theme), a 2px plum border and a plum-black shadow
  `0 2px 4px rgb(48 10 45 / 0.33)`. Hover: plum dark `#490a4d` and the shadow
  grows to `0 8px 8px`.
- **Inter Bold for controls, a grotesque for text.** Vantive sets text in
  Acumin and every control in Inter Bold. We do the same with free fonts:
  Archivo for text, Inter Bold for buttons and links.
- **The `>>>` marker.** Vantive opens sections with three chevrons followed by a
  thin rule. We use it as a section marker on patient and console overview
  screens, and as the forward-action icon on buttons (below). Never as
  decoration elsewhere.
- **The home mark is the single Vantive V.** The top-left product mark on every
  app (sign-in, MyPD, clinic rail, console rail, under the hood) is one V from
  the Vantive logo (Figma component `Brand/Vantive V`, 23 × 18), never the
  chevrons. Keep its shape; scale it evenly, never stretch it.
- **Shadows are tinted plum-black, never grey.** Used only on primary buttons,
  popovers, menus and dialogs. Cards in tools are flat with a hairline border.

What we fix from Vantive's own products: their secondary button border (sage)
is 1.3:1 and fails WCAG, disabled buttons are 40% opacity, MyPD has dead-end
sign-in with no help, and Sharesource shows status with icons only. None of
those carry over.

## 3. Buttons

All buttons: full pill radius, Inter Bold, sentence case, 8px gap to an icon,
`transition` on named properties only, press `scale(0.97)` for 160ms.

| Variant     | Fill                | Label                | Border                  | Hover                         |
| ----------- | ------------------- | -------------------- | ----------------------- | ----------------------------- |
| Primary     | `primary`           | `primary-foreground` | 2px `primary`           | `primary-hover`, shadow grows |
| Secondary   | `background`        | `primary`            | 2px `input` (3.8:1)     | `accent` fill                 |
| Quiet       | transparent         | `primary`            | none                    | `accent` pill appears         |
| Destructive | `destructive`       | white                | 2px `destructive`       | one step darker               |
| Icon        | `accent`            | `foreground`         | none                    | `selected`; 44px circle       |
| On chrome   | `chrome-foreground` | `chrome`             | 2px `chrome-foreground` | `chrome-muted` fill           |

| Size | Height | Padding   | Label | Where                                |
| ---- | ------ | --------- | ----- | ------------------------------------ |
| lg   | 52px   | 12px 24px | 16px  | Patient screens, sign-in             |
| md   | 44px   | 10px 20px | 15px  | Clinic, console, presenter (default) |

There is no smaller size: 44px is the minimum touch target.

- **Forward actions carry the chevrons.** "Confirm and send", "Start with Maria
  G.", "Confirm reorder": a trailing `›››` mark, 12px tall. The mark is
  Vantive's own chevron: the three-part V from the Vantive logo, filled and
  rotated to point forward, repeated three times (Figma component
  `Icon/Forward`, 33 × 12). Never draw it as stroked or text chevrons, and
  never stretch it. On hover the chevrons step right one at a time (2px, 40ms
  stagger), only on devices with a mouse (`@media (hover: hover)`). No other button gets an icon unless the icon says something the
  label doesn't.
- **On dark chrome** (Vantive console header, presenter view) never use plum:
  it is 1.7:1 on `chrome`. Use the On chrome variant, with `chrome-ring` focus.
- **One primary per view.** Everything else is secondary or quiet.
- **Focus:** 2px ring in `ring` with 2px offset (`chrome-ring` on dark chrome).
- **Disabled:** `muted` fill, `muted-foreground` label, no shadow, and a line of
  text nearby saying why ("Waiting for nurse approval"). Never opacity alone.
- **Loading:** the label changes in place ("Sending…") and the width stays put.

## 4. Type

Archivo for all text. Inter Bold for buttons and links. Weights 400, 500 and
600; 700 only in buttons. Sentence case everywhere, no tracked uppercase.
Numbers that line up or change use `tabular-nums`.

| Role         | Size / line | Weight | Notes                             |
| ------------ | ----------- | ------ | --------------------------------- |
| Display      | 32 / 38     | 600    | Patient status line only. -0.02em |
| Page title   | 28 / 34     | 600    | -0.02em                           |
| Section      | 20 / 28     | 600    |                                   |
| Card title   | 17 / 24     | 600    |                                   |
| Body         | 16 / 24     | 400    | Patient body is never below 16    |
| Table, dense | 14 / 20     | 400    | Clinic and console                |
| Meta         | 13 / 18     | 400    | Desktop only, `muted-foreground`  |

Line length: 65ch at most for running text.

## 5. Space, layout and surfaces

- 4px grid. Steps: 4, 8, 12, 16, 24, 32, 48, 64. No one-off values.
- Space inside a group is smaller than space between groups. A title sits 4 to
  6px above its metadata, and further from the next item.
- Text sits at least 12px in from the edge of any card, row or panel.
- Desktop tools: 1440px design width, 32px page gutters, 64px header,
  content max 1376px. Patient: 390px design width, 20px edge padding.
- Radii: controls and badges 8px, cards 12px (Vantive's card radius), dialogs
  16px, buttons full pill. Nested radius = outer radius minus padding.
- Group with space and hairline dividers. Don't put every block in its own
  bordered card. Vary block widths; never three equal tiles in a row.
- Edges either align exactly or sit 8px or more apart.

## 6. Risk and data

- **Risk badge:** 8px radius (not a pill), `-surface` fill, 1px border and text
  in the base risk color, 16px icon, then the label "High risk", "Medium risk"
  or "On track". Never color alone, never the word without the shape.
- **Tables:** one grid template per table, fixed columns, numbers right
  aligned and tabular, empty cells keep their column. On a phone each row
  becomes a card in the same order.
- **Change always names its comparison:** "Fluid removal down 20% vs. her
  first 2 weeks", never "down 20%".
- **One big number per screen at most.** Everything else is a line of text.
  The clinic dashboard is the one exception: a single strip of counts (DESIGN.md §7).
- No sparklines in every row, no stat-card grids, no charts that only decorate.
  The dashboard queue's 7-night squares are the patient's own data and the only per-row chart.

## 7. Motion

- One curve: `cubic-bezier(0.23, 1, 0.32, 1)`. Press 160ms, menus 200ms,
  sheets and drawers 320 to 400ms. Never `ease-in`, never `transition: all`,
  never from `scale(0)`.
- Animate only `transform` and `opacity`, apart from the three named
  exceptions in DESIGN.md §10 (icon blur crossfade, mask reveal, disclosure height).
- Tables, lists and numbers don't animate when they load or refresh. Only a
  change the user caused animates (a task closing slides out over 200ms).
- A new flag arriving during the demo: the row fades in and its rank number
  settles, once. No pulse, glow or shimmer on anything that isn't live, except
  the one success pulse on a confirmed save (DESIGN.md §10).
- `prefers-reduced-motion`: keep fades and color changes, drop movement.

## 8. Copy on screen

Follow PRODUCT.md voices. On every screen:

- Sentence case, no exclamation marks, no greeting headlines on tools, no
  trailing periods on labels or buttons.
- Every recommendation reads as a suggestion: "Suggested next step".
- Units in words: "24 solution bags (5 L)". Dates as "Tue, Mar 3".
- Never use "·" as a separator. Use a line break, a comma, or a new column.
- No stock words: seamless, unlock, elevate, empower, effortless, journey.
- Demo environment banner on every screen. Every Microsoft or Vantive system
  is named with "(simulated)".

## 9. Remove before calling it done (the AI-look checklist)

- Purple or indigo gradients, gradient text, glows, colored shadows that aren't
  the plum-black brand shadow
- Sparkle, wand or star icons, "AI" or "New ✨" badges, emoji as icons
- A letter in a colored square as a logo or avatar placeholder
- Everything in a bordered card, three equal cards in a row, everything centered
- Colored left-border accent cards
- Pills on things you can't press
- Uppercase tracked labels, 700 to 900 headings
- Mixed icon sets or stroke widths (use lucide, 16 or 20px, 1.75 stroke)
- Fade-in on every section, infinite pulses, `hover:scale` on cards
- Stock copy, triads, cheering closers, numbers in every slot
- The over-correction: a beige page or an analog look chosen only to seem
  "not AI"

## 10. Every screen ships with its states

Loading (skeletons shaped like the real content, no layout shift), empty (says
what will appear and when), error (what happened, what is safe, what to do;
from PRODUCT.md), and edge cases: long names, missing care partner, 320px
width, 200% zoom, values out of range.

## 11. Build and review checks

Before calling code done, review it against
[references/web-interface-guidelines.md](references/web-interface-guidelines.md)
and report findings as `file:line`. Then check these, which matter most here:

- **Interaction.** Every control is a `<button>` or a link, never a clickable
  `<div>`. A clickable table row also has a real link on the patient's name, so
  it works with a keyboard and Cmd-click. Targets are 44px with 8px between
  them. Visual feedback arrives within 100ms of a press.
- **Focus.** `:focus-visible` only. The sticky header and Demo environment
  banner never cover the focused control (`scroll-padding-top`). Dialogs and
  multi-step flows always have a way back or out.
- **Status that changes.** A new flag or order status is announced once as a
  full phrase in a polite live region ("Maria G. moved to high risk"), without
  moving focus.
- **Forms.** A visible label on every input, `autocomplete` and the right
  `type`, errors under the field linked with `aria-describedby`, and after a
  failed submit, focus moves to the first error. Validate on blur. Never block
  paste. A destructive action gets a confirm step or an undo.
- **Text.** `…` not `...`; loading labels end with it ("Sending…"). Curly
  quotes. A non-breaking space between a number and its unit ("5&nbsp;L").
  `text-wrap: balance` on headings. Long names wrap, and flex children get
  `min-w-0`. Dates and numbers go through `Intl`.
- **State in the URL.** Filters, the selected patient and the selected order
  live in the URL, so a presenter can deep-link a scene.
- **Mobile.** Never disable zoom, use `min-h-dvh` rather than `100vh`,
  respect safe-area insets on the patient screens, and set
  `touch-action: manipulation`.
- **Dark theme.** `color-scheme: dark` on `<html>`, and a `theme-color` meta
  tag that matches the page background.

Where these sources disagree with this file, this file wins: sentence case,
not Title Case; "and", not "&"; disabled is a muted fill plus a reason line,
not opacity; lists don't stagger in when they load; and the generic
"healthcare" palettes (medical blue, soft or neumorphic surfaces) don't apply,
because Vantive's palette does.

## Sources

Adapted from vantive.com's live CSS (audited 2 Dec 2026). Ideas adapted from
these projects; only the Web Interface Guidelines file is included, unchanged:

- unslop by heydamir, CC BY 4.0: https://github.com/heydamir/unslop
- emilkowalski/skills, MIT: https://github.com/emilkowalski/skills
- stageshow by Benji Taylor, MIT: https://github.com/benjitaylor/skills/tree/main/stageshow
- antialgorithm by mankidev, MIT: https://github.com/mankidev/antialgorithm
- design-extract, MIT: https://github.com/Manavarya09/design-extract
- awesome-design-skills by bergside, MIT: https://github.com/bergside/awesome-design-skills
- Web Interface Guidelines by Vercel, MIT: https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines
- ui-ux-pro-max by nextlevelbuilder, MIT: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
