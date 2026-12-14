---
# DESIGN TOKENS (machine-readable). Assigned to Grace. Filled in by the team after the
# Vantive brand audit and the design direction in .claude/skills/vantive-ui.
# When this changes, update src/index.css to match.
name: Home PD Retention Engine
version: 0.3.0
colors:
  # Brand primitives, audited from vantive.com on 2026-11-28 (see section 1)
  palette-plum: '#72256b'
  palette-plum-dark: '#490a4d'
  palette-forest: '#105742'
  palette-forest-dark: '#142128'
  palette-fern-dark: '#3a6142'
  palette-sage: '#cddfd7'
  palette-sage-light: '#f0f7f3'
  palette-sage-ink: '#6f8a7c' # derived from sage, for input borders (3:1)
  palette-cream: '#fffaeb'
  palette-gray: '#49454f'
  # Semantic roles. Code uses these, never the palette names.
  background: '#ffffff'
  foreground: '#142128' # forest-dark ink
  muted: '#f0f7f3'
  muted-foreground: '#49454f'
  border: '#cddfd7'
  input: '#6f8a7c'
  primary: '#72256b' # plum = act here. Buttons, links, focus, selection
  primary-hover: '#490a4d'
  primary-foreground: '#fffaeb' # cream label on plum, as vantive.com does
  ring: '#72256b'
  secondary: '#f0f7f3'
  secondary-foreground: '#142128'
  accent: '#f0f7f3'
  accent-foreground: '#142128'
  selected: '#cddfd7' # selected nav item, chosen option. Hover stays accent
  selected-foreground: '#142128'
  brand: '#105742' # forest = Vantive identity only
  brand-foreground: '#ffffff'
  chrome: '#142128' # dark app chrome (presenter, Vantive console header)
  chrome-foreground: '#fffaeb'
  chrome-muted: '#cddfd7'
  chrome-ring: '#fffaeb' # focus ring on chrome (plum is 1.7:1 there)
  simulated: '#fffaeb' # cream = simulated or demo-only content
  simulated-foreground: '#142128'
  simulated-border: '#e8d9a8'
  risk-high: '#a8322a' # always paired with a text label
  risk-high-surface: '#fbebe8'
  risk-medium: '#7a5200'
  risk-medium-surface: '#fcf1d9'
  risk-ok: '#3a6142'
  risk-ok-surface: '#f0f7f3'
  destructive: '#a8322a'
  destructive-foreground: '#ffffff'
colors-dark:
  # Dark theme (`.dark` on <html>). Same token names, remapped. Derived from the
  # brand hues so plum and the risk colors still pass AA on night surfaces.
  palette-plum-light: '#d8a6d0'
  palette-plum-lighter: '#e8c4e2'
  palette-night: '#0c1519'
  palette-night-surface: '#1c2d33'
  palette-night-raised: '#22363d'
  palette-night-line: '#2e4249'
  palette-night-selected: '#34505a'
  palette-sage-mist: '#b4c2bb'
  background: '#142128'
  foreground: '#f0f7f3'
  card: '#1c2d33'
  popover: '#22363d'
  muted: '#1c2d33'
  muted-foreground: '#a9b8b0'
  border: '#2e4249'
  input: '#6f8a7c'
  primary: '#d8a6d0'
  primary-hover: '#e8c4e2'
  primary-foreground: '#142128'
  ring: '#d8a6d0'
  secondary: '#22363d'
  secondary-foreground: '#f0f7f3'
  accent: '#22363d'
  accent-foreground: '#f0f7f3'
  selected: '#34505a'
  selected-foreground: '#f0f7f3'
  brand: '#105742'
  brand-foreground: '#ffffff'
  chrome: '#0c1519'
  chrome-foreground: '#fffaeb'
  chrome-muted: '#cddfd7'
  chrome-ring: '#fffaeb'
  simulated: '#2b2818'
  simulated-foreground: '#fffaeb'
  simulated-border: '#6b5f3a'
  risk-high: '#f4a196'
  risk-high-surface: '#3a1d1b'
  risk-medium: '#e8c070'
  risk-medium-surface: '#33290f'
  risk-ok: '#9fc9a6'
  risk-ok-surface: '#1f3326'
  destructive: '#f4a196'
  destructive-foreground: '#142128'
typography:
  font-family: Archivo # free grotesque closest to Acumin (Vantive's licensed text face)
  font-family-control: Inter # weight 700, buttons and links, as vantive.com does
  scale: 13 / 14 / 16 / 17 / 20 / 28 / 32
  line-heights: 20 / 20 / 24 / 24 / 28 / 36 / 40 # all on the 4px baseline
  weights: 400 / 500 / 600 # 700 only in buttons
spacing:
  base: 4px
  steps: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64
radius:
  control: 8px # inputs, badges, tags
  card: 12px
  dialog: 16px
  button: 9999px # the pill is reserved for things you can press
shadow:
  button: '0 2px 4px rgb(48 10 45 / 0.33)'
  button-hover: '0 8px 8px rgb(48 10 45 / 0.33)'
  overlay: '0 8px 24px rgb(48 10 45 / 0.2)' # popovers, menus, dialogs. Cards stay flat
breakpoints:
  # Every screen must fit all widths from min to wide. The other values are the
  # widths each area is designed at first.
  min: 320px
  patient: 390px
  clinic: 1440px
---

# DESIGN.md

This file lists the colors, typography, spacing and component rules that the
app's code is built from. Claude Code reads it at the start of every session,
so a design decision made in Figma only reaches the code after it has been
written down here.

Status: every section is filled in. The fuller design direction, with the
reasons behind each rule, is the `vantive-ui` skill in
`.claude/skills/vantive-ui/SKILL.md`. If the two disagree, fix whichever is
wrong in the same pull request.

## 1. Brand foundation

Source: the public site [vantive.com](https://www.vantive.com/), audited on
2026-11-28 across the home page, What We Do, the digital solutions page, Who
We Are, the patients and caregivers page, News and Contact Us. The colors below
come from the site's own CSS palette variables, so they are exact.

| Brand color | Hex       | How vantive.com uses it                             |
| ----------- | --------- | --------------------------------------------------- |
| Plum        | `#72256b` | Page heroes, footer, primary buttons, links, logo   |
| Plum dark   | `#490a4d` | Pressed and hover states                            |
| Forest      | `#105742` | All body text and headings, icons, one feature band |
| Forest dark | `#142128` | Darkest tone in the palette                         |
| Fern dark   | `#3a6142` | Secondary text accents                              |
| Fern        | `#6ca074` | Secondary text (fails contrast on white, see below) |
| Sage        | `#cddfd7` | Dividers, card borders, active menu item            |
| Sage light  | `#f0f7f3` | Region selector and quiet button backgrounds        |
| Cream       | `#fffaeb` | Text on plum heroes, cookie banner buttons          |
| Gray        | `#49454f` | Muted text                                          |
| Error       | `#de5242` | Form errors                                         |

The site's typeface is Acumin (Adobe, licensed). Typography is set in section 3.

### What we keep and what we change

We use the brand's colors. We don't copy every way the site uses them, because
some uses would give one color two meanings or fail contrast in a clinical
tool:

- **Forest green is not body text here.** The site sets all text in forest
  green. In a risk tool green reads as "on track", so green text everywhere
  would make every row look fine. Body text uses forest dark `#142128`, a
  near-black from the same palette.
- **Plum means "you can act here", nothing else.** The site uses plum for
  heroes, headings, buttons and links at once. We keep it for actions, links,
  focus and selection, and don't use it for background regions or headings,
  so the next step is the one plum thing on screen.
- **Fern `#6ca074` is not used for text.** It is 3.0:1 on white, below the
  4.5:1 AA minimum.
- **The brand error red is darkened.** `#de5242` is 3.9:1 on white, which fails
  for small text. Risk-high uses `#a8322a` (6.7:1), from the same hue.
- **Cream gets one job.** The site uses cream for hero text and cookie
  buttons. Here it marks simulated data and the demo banner only.
- **Brand plum never sits on forest dark.** The pair is 1.7:1. On dark chrome,
  focus uses `chrome-ring` (cream). The dark theme uses a lighter plum,
  `#d8a6d0`, from the same hue (section 2).

### What the brand doesn't supply

The palette has no amber or warning color, and only one red. Risk needs three
clear levels, so `risk-medium` is a dark amber (`#7a5200`) added for that one
purpose. It is functional, not part of the brand, and appears only on risk.

### Brand marks

Both marks come from the Vantive logo (`vantive.com` logo SVG), so they are
the brand's own shapes, not lookalikes. Draw them only from the Figma
components or the matching SVG in code. Never retype them as text (`>>>`,
`›››`), never draw them as stroked lines, and never stretch them.

| Mark             | Shape                                                 | Figma component   | Where it goes                                 |
| ---------------- | ----------------------------------------------------- | ----------------- | --------------------------------------------- |
| Vantive V        | The single three-part V from the logo                 | `Brand/Vantive V` | Top-left home mark on every app, nowhere else |
| Forward chevrons | The same V rotated to point forward, repeated 3 times | `Icon/Forward`    | Forward-action buttons and flow arrows        |

- **The home mark is the V, never chevrons.** Sign-in, MyPD, the clinic
  header and rail, the Vantive console rail and under the hood all open with
  the V beside the product name. Base size 23 × 18, scaled evenly (up to about
  32 × 25 on the sign-in brand panel). It takes the color of its surface: plum
  on light, cream on the plum sign-in panel, `chrome-foreground` on dark rails,
  the dark-theme plum under the hood.
- **Chevrons mean "forward".** A forward-action button ("Start your check-in",
  "Send order", "Start with Maria G.") ends with the chevrons at 12px tall
  (33 × 12), in the button's text color. Flow arrows between steps use the same
  mark. Back, close and plain links don't get chevrons.
- **Chevron bands are the only decorative use.** A faded field of chevrons may
  sit behind the sign-in brand panel and beside the patient greeting, in
  `plum-lighter` or at low opacity. Nowhere else.

## 2. Color and what each color means

The clinic, Vantive and presenter screens are tools: color marks what to act
on and what needs attention, and the rest of the screen stays quiet (white,
sage and dark ink). Patient screens follow the same rules with more white
space.

Colors are written in OKLCH in `src/index.css`. Each value is the exact
conversion of the brand hex in this file (round-trip checked), with the hex
kept beside it as a comment. A new tint (a hover, a pressed state) is derived from an existing token
with `color-mix(in oklch, …)` rather than added as a new hex, so it stays in
the same hue in both themes.

There are two themes, light and dark, and every screen supports both. Users
choose System, Light or Dark in the "Settings and account" menu at the foot
of the rail, or behind the settings button in the top bar (System follows the
device setting). MyPD has its own app bar and follows the device setting. The dark theme is designed separately, not an inverted light theme:
see "Dark theme" below.

Each color family has one meaning everywhere in the product:

| Family | Meaning                                  | Tokens                                                        |
| ------ | ---------------------------------------- | ------------------------------------------------------------- |
| Plum   | You can act here                         | `primary`, `primary-hover`, `ring`                            |
| Forest | This is Vantive                          | `brand`, `chrome`, `foreground` (dark ink)                    |
| Sage   | Calm surface, hover, selected, separator | `muted`, `secondary`, `accent`, `selected`, `border`, `input` |
| Cream  | Simulated or demo-only                   | `simulated`, `simulated-foreground`, `simulated-border`       |
| Red    | Urgent: high risk, or can't be undone    | `risk-high`, `risk-high-surface`, `destructive`               |
| Amber  | Watch: medium risk                       | `risk-medium`, `risk-medium-surface`                          |
| Fern   | On track: no flag                        | `risk-ok`, `risk-ok-surface`                                  |

### Rules

- **One plum action per view.** The suggested next step or main action is the
  only filled plum button. Other actions use `secondary` or `outline`.
- **Plum is not decoration.** No plum headings, plum backgrounds, plum icons
  that aren't controls, or plum chart series. The one exception is the
  Vantive V home mark, which is the brand logo (see "Brand marks").
- **Forest is identity, not status.** Use `chrome` for dark headers
  (presenter view, Vantive console). Never use it to mean "good".
- **Risk is never color alone.** Every risk color appears with its text label
  ("High risk", "Watch", "On track") and an icon. Badges use the `-surface`
  token as the fill and the base token for text, icon and border.
- **On track stays quiet.** Patients with no flag get the fern label on a sage
  surface, so red and amber rows are what the eye lands on.
- **Simulated is cream.** The demo banner, "Simulated" tags on Microsoft and
  Vantive integrations, and sample-data notes use `simulated` with
  `simulated-border`.
- **Hover and selected are different steps.** Hover uses `accent`. Selected
  (current nav item, chosen option, picked row) uses `selected` with
  `selected-foreground` text, never plum text.
- **Focus on dark chrome is cream.** Controls on `chrome` use `chrome-ring` for
  their focus outline.
- **Control edges use `input`, not `border`.** `border` is too faint (1.4:1)
  to be the only visible edge of a button, field or toggle.
- **Text uses `foreground` or `muted-foreground`.** Don't lighten text with
  opacity.
- **No `dark:` classes in feature code.** Tokens change with the theme, so
  `bg-card` or `text-risk-high` is already right in both themes.

### Contrast (WCAG 2.2 AA)

Checked with the WCAG 2.x formula. Body text needs 4.5:1; large text and
control edges need 3:1.

| Pair                                      | Ratio  | Use                                        |
| ----------------------------------------- | ------ | ------------------------------------------ |
| `foreground` on `background`              | 16.4:1 | Body text                                  |
| `foreground` on `simulated`               | 15.8:1 | Demo banner                                |
| `muted-foreground` on `background`        | 9.3:1  | Secondary text                             |
| `muted-foreground` on `muted`             | 8.6:1  | Text on sage panels                        |
| `primary` on `background`                 | 9.6:1  | Links, focus ring                          |
| `primary-foreground` on `primary`         | 9.2:1  | Primary button                             |
| `primary` on `muted`                      | 8.8:1  | Links on sage panels                       |
| `brand-foreground` on `brand`             | 8.5:1  | Forest header                              |
| `chrome-foreground` on `chrome`           | 15.8:1 | Dark chrome text                           |
| `chrome-muted` on `chrome`                | 11.8:1 | Dark chrome secondary text                 |
| `risk-high` on `risk-high-surface`        | 5.8:1  | High-risk badge                            |
| `risk-high` on `background`               | 6.7:1  | High-risk text                             |
| `risk-medium` on `risk-medium-surface`    | 6.2:1  | Watch badge                                |
| `risk-ok` on `risk-ok-surface`            | 6.5:1  | On-track badge                             |
| `selected-foreground` on `selected`       | 11.8:1 | Selected item                              |
| `chrome-ring` on `chrome`                 | 15.8:1 | Focus on dark chrome                       |
| `destructive-foreground` on `destructive` | 6.7:1  | Destructive button                         |
| `input` on `background`                   | 3.8:1  | Input borders                              |
| `border` on `background`                  | 1.4:1  | Dividers only, never a control's only edge |

Don't pair `primary` with `chrome` (1.7:1).

### Dark theme

The dark theme uses forest dark as the page, lighter night surfaces for cards
and menus (raised surfaces get lighter, not shadowed), sage light for text, and
lighter tints of plum and the risk hues. Each family keeps its meaning. The
values are in the `colors-dark` block at the top of this file.

| Pair (dark)                               | Ratio  | Use                               |
| ----------------------------------------- | ------ | --------------------------------- |
| `foreground` on `background`              | 15.1:1 | Body text                         |
| `foreground` on `card`                    | 13.1:1 | Text on cards                     |
| `muted-foreground` on `background`        | 8.9:1  | Secondary text                    |
| `muted-foreground` on `popover`           | 6.8:1  | Secondary text in menus           |
| `muted-foreground` on `selected`          | 4.7:1  | Secondary text on a selected item |
| `primary` on `background`                 | 8.1:1  | Links, focus ring                 |
| `primary` on `card`                       | 7.0:1  | Links on cards                    |
| `primary-foreground` on `primary`         | 8.1:1  | Primary button                    |
| `selected-foreground` on `selected`       | 7.9:1  | Selected item                     |
| `foreground` on `simulated`               | 14.2:1 | Demo banner                       |
| `chrome-foreground` on `chrome`           | 17.7:1 | Dark chrome text                  |
| `risk-high` on `risk-high-surface`        | 7.6:1  | High-risk badge                   |
| `risk-high` on `card`                     | 7.1:1  | High-risk text                    |
| `risk-medium` on `risk-medium-surface`    | 8.3:1  | Watch badge                       |
| `risk-ok` on `risk-ok-surface`            | 7.3:1  | On-track badge                    |
| `destructive-foreground` on `destructive` | 8.1:1  | Destructive button                |
| `input` on `background`                   | 4.4:1  | Input borders                     |
| `input` on `card`                         | 3.8:1  | Input borders on cards            |
| `border` on `background`                  | 1.6:1  | Dividers only                     |

In dark, `primary` text on `selected` is 4.2:1, which is another reason
selected items use `selected-foreground`, not plum.

## 3. Typography

Archivo for all text, the free grotesque closest to Vantive's Acumin. Inter Bold
for buttons and links, as vantive.com does. Both load from Google Fonts in
`index.html`, with system sans-serif as the fallback.

| Role         | Size / line | Weight | Tailwind                          | Use                            |
| ------------ | ----------- | ------ | --------------------------------- | ------------------------------ |
| Display      | 32 / 40     | 600    | `text-display`                    | Patient status line only       |
| Page title   | 28 / 36     | 600    | `text-title`                      | One `h1` per screen            |
| Section      | 20 / 28     | 600    | `text-section`                    | `h2`                           |
| Card title   | 17 / 24     | 600    | `text-card-title`                 | `h3`, card and panel headings  |
| Body         | 16 / 24     | 400    | `text-base`                       | Patient body is never below 16 |
| Table, dense | 14 / 20     | 400    | `text-sm`                         | Clinic, console, presenter     |
| Meta         | 13 / 20     | 400    | `text-meta text-muted-foreground` | Desktop only                   |

- Weights 400, 500 and 600. 700 only in buttons.
- Display and page title use `-0.02em` tracking, meta `+0.01em` (built into the tokens).
- Every line height is a multiple of 4px, so baselines line up across columns.
- Kerning, ligatures and optical sizing are on for all text (`src/index.css`).
  `font-size-adjust: ex-height 0.526` (Archivo's measured x-height, and Inter's too) keeps the fallback face at Archivo's
  x-height, so a slow font load doesn't change the size of the text.
- Sentence case everywhere. No uppercase tracked labels.
- Numbers that line up or change use `tabular-nums`. Tables, `time`, `data`,
  `output` and anything marked `data-numeric` get it by default.
- Running text is 65ch wide at most (`.measure`). Paragraphs use
  `text-wrap: pretty` so the last line is never one word; headings balance.

## 4. Layout and spacing

- 4px grid. Steps: 4, 8, 12, 16, 24, 32, 48, 64 (Tailwind 1, 2, 3, 4, 6, 8,
  12, 16). No one-off values.
- Space inside a group is smaller than space between groups. Text sits at
  least 12px in from the edge of any card, row or panel.
- Radii: controls, inputs, badges and tags 8px (`rounded-lg`), cards 12px
  (`rounded-xl`), dialogs 16px (`rounded-2xl`), buttons full pill
  (`rounded-full`). Only things you can press are pills.
- Group with space and hairline dividers. Not every block needs a bordered card.

| Area                       | Designed at | Page padding            | Content width |
| -------------------------- | ----------- | ----------------------- | ------------- |
| Patient                    | 390px       | 20px                    | 560px max     |
| Clinic, Vantive, presenter | 1440px      | 32px (16px below 768px) | 1376px max    |

How layouts adjust between 320px and a large desktop:

- **Patient:** one column at every width. Above 768px the column centers at
  560px; nothing else changes.
- **Tools:** the side rail collapses to a top bar below 1024px. Two-pane
  layouts (list and detail) stack below 1024px, list first. Tables scroll inside
  their own container from 768px to 1024px and turn into one card per row below
  768px, keeping the column order.
- **The tool frame** (`src/app/Shell.tsx`, clinic, Vantive and presenter): a
  240px left rail from 1024px. From the top: the V and "Home PD / Retention
  Engine", who is signed in (name, then role; no photo or initials badge here), the
  modules with a 20px lucide icon each (set by `icon` in the module's
  manifest), and "Settings and account" at the foot. The selected module uses
  `selected`, hover uses `accent`, and nav items are 8px radius, never pills.
  The presenter sees every area, so their modules are grouped under Clinic,
  MyPD, Demo and Vantive headings. The demo banner is sticky and 32px tall
  above the rail. Below 1024px the same parts sit in a top bar: the V, then the
  person and a 44px settings button, then the modules in a row that wraps.
- Text wraps, never truncates without a way to see the whole value. Flex
  children get `min-w-0`. Nothing scrolls sideways at 320px.

## 5. Components

Shared components live in `src/ui/`. Use them; don't build your own version.
Need a variant? Build it in your feature folder and open a "Shared component
request" issue.

| Component                                  | File                        | Use                                                                                                                                                                                                                     |
| ------------------------------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                   | `src/ui/button.tsx`         | Variants `primary` (one per view), `secondary`, `quiet`, `destructive`, `chrome`. Sizes `lg` (52px, patient and sign-in) and `md` (44px, tools, default). `icon` is a 44px circle. `forward` adds the trailing chevrons |
| `RiskBadge`                                | `src/ui/risk-badge.tsx`     | A patient's risk level: icon, text label and color together                                                                                                                                                             |
| `FiveDayClock`                             | `src/ui/five-day-clock.tsx` | Time left on a task before it escalates to the clinic manager                                                                                                                                                           |
| `PhaseTag`                                 | `src/ui/phase-tag.tsx`      | v1, Phase 2 or Phase 3 tag. Shows only when the presenter turns phase labels on                                                                                                                                         |
| `SimulatedTag`                             | `src/ui/simulated-tag.tsx`  | Marks a Microsoft or Vantive system, or data, as simulated                                                                                                                                                              |
| `LoadingState`, `EmptyState`, `ErrorState` | `src/ui/states.tsx`         | The three non-normal states of any screen or panel (section 6)                                                                                                                                                          |
| `Portrait`                                 | `src/ui/portrait.tsx`       | A demo persona's round photo, beside their written name. Falls back to a person icon. Where it goes and the rules: below the table                                                                                      |

**Persona photos.** Realistic photos of made-up people (AI-generated, never a
real patient, staff member or stock model), one per persona in
`src/assets/portraits/`, named from the display name (`maria-g.jpg`). They
appear on the sign-in rows, the MyPD account button and the Care team cards
(nurse and care partner), and nowhere in the clinic, Vantive or presenter
tools, where the name alone is enough. A photo never stands alone: the name is
written beside it or in the control's label, so the image has empty alt text.
Never initials badges. The demo banner already marks everyone as simulated.

Buttons are built on shadcn/ui `button`. Add other shadcn/ui primitives
(input, dialog, table) to `src/ui/` through Grace, restyled to these tokens.

## 6. States

Every screen and panel designs all of these:

- **Loading:** a skeleton shaped like the real content, so nothing shifts when
  data arrives. Mock APIs add a short `delay()` so this state is real.
- **Empty:** says what will appear here and when ("No open tasks. New flags show
  up here each morning").
- **Error:** what happened, what is safe, what to do, plus a "Try again" button.
  Never blame the user. Example: "We couldn't load treatments. Nothing was lost.
  Try again in a moment."
- **Success:** confirm in place, in words ("Task closed"). No toasts that vanish
  before they're read.
- **Simulated or sync delay:** cream `simulated` surface with the `SimulatedTag`,
  and plain words about the delay ("Last synced from the cycler (simulated) 2
  hours ago").
- **Edge cases:** long names wrap, a missing care partner has its own line,
  values out of range are labeled, 200% zoom still works.

## 7. Data display

Chart colors are set: risk follows section 2, and charts of a patient's own
trends use forest `#105742` for the main line, with sage `#cddfd7` for ranges
and gridlines (tokens `chart-series` and `chart-range`; in dark mode the series
turns sage so it stays visible). Red, amber and plum are never chart series
colors: plum reads as "press here" and amber reads as a risk level.

- **Nights that fell short:** an outlined bar or a lighter sage segment, with a
  text label ("Early") in `muted-foreground`. Never amber: it is the patient's
  own data, not a verdict.
- **Warnings inside a chart:** amber may mark a real warning that is not a
  series, such as the days without supplies on the supply runway, always with
  a text line saying it.
- **Swatches and markers** are 2px-radius squares, not pills (pills are for
  things you can press).
- **Tooltips:** every column chart uses `ChartPlot` from `src/ui/chart-tooltip.tsx`.
  Pointing at a column, tapping it, or focusing the chart and pressing the arrow
  keys highlights the column and shows a `popover` card: the date as the title,
  then label and value rows with the key swatch, and an optional note
  ("Baseline night"). The chart is one tab stop; Escape hides the tooltip.
  Charts that share an axis highlight the same column together. A tooltip adds
  detail; the caption and on-chart labels still carry the point without it.

- **Risk badge:** 8px radius (not a pill), the risk `-surface` fill, a 1px border
  and text in the risk color, a 16px icon (triangle alert, circle alert, circle
  check), then "High risk", "Medium risk" or "On track" at 14px medium. The
  `plain` style drops the box, for rows on a tinted surface. Never color alone.
- **5-day clock:** "Day 3 of 5" next to five 10 by 4px segments, filled up to
  today in `foreground`. Days 4 and 5 turn amber (`risk-medium`); past day 5
  every segment is red (`risk-high`) and the text reads "Overdue by 1 day".
- **Phase tag:** neutral `muted` tag reading "v1", "Phase 2" or "Phase 3".
- **Tables:** fixed columns, numbers right aligned and tabular, empty cells keep
  their column, one card per row on a phone.
- **Change names its comparison:** "Fluid removal down 20% vs. her first 2
  weeks", never "down 20%". One big number per screen at most, except on the
  clinic dashboard (below).
- **The clinic dashboard** (clinic home) is the one place for a row of counts:
  one bordered strip, not separate stat cards, each cell a link to the
  matching filter on Today's calls. Every count is this demo's own simulated
  caseload, never a research figure. Under it, the start card is the heaviest
  block, then a dense queue table. Each queue row may carry the patient's last
  7 nights as 7 small squares (their own data, chart colors, with a text
  version for screen readers); that is the only per-row chart.
- **Trend charts:** label the line directly, name the unit on the axis, mark the
  patient's own baseline as a sage range.

## 8. Content and tone

Voices come from `PRODUCT.md`.

- **Patients and care partners:** plain words at a 6th to 8th grade level,
  calm, no blame. Talk to "you". Short sentences.
- **Clinic and Vantive staff:** precise and scannable. Lead with the patient and
  the reason, then the suggested next step.
- Every recommendation is a suggestion: "Suggested next step". The nurse and
  nephrologist decide.
- Sentence case, no exclamation marks, no trailing periods on labels or buttons.
- Units in words with a non-breaking space ("5&nbsp;L"). Dates as "Tue, Mar 3".
- Never use "·" as a separator. Use a line break, a comma or a new column.
- Never: seamless, unlock, elevate, empower, effortless, journey, "AI-powered".
- Every Microsoft or Vantive system is named with "(simulated)".

### MyPD in Spanish

MyPD can be read in Spanish (the "Ver en español" button at the foot of every
MyPD screen). Staff screens and the demo banner stay English.

- Write each line beside its English twin: `t('Supplies', 'Suministros')` in a
  screen, `tr(lang, …)` in a content function. Never glue English fragments into
  a Spanish sentence: write the whole sentence for each case.
- Use "usted", never "tú". Keep the same words everywhere: _suministros_ (supplies),
  _cicladora_ (cycler), _equipo de atención_ (care team), _equipo de enfermería_
  (the nurse, since the nurse's gender isn't known), _acompañante_ (care partner),
  _diálisis peritoneal_ (PD).
- Dates come from `formatDate()` in `src/app/language.ts`, which capitalizes the
  first letter. Lower-case a date that falls mid-sentence ("Llega el viernes, 6 de
  marzo").
- Spanish runs about a quarter longer. Check every new string at 320px.
- Data the patient or the seed typed (a trip's name, a relationship we don't know,
  a nurse's message) is shown as typed.
- A native speaker should review the medical wording before it's presented as final.

## 9. Accessibility minimums

The target is WCAG 2.2 AA. It includes WCAG 2.1 AA, the level the HHS Section
504 rule requires of US health care providers, so meeting 2.2 meets both.
`e2e/a11y.spec.ts` runs the axe WCAG 2.2 AA rules on every screen, as the role
that uses it, in both themes and at phone width. A new screen gets a line there.
The rules below are the ones axe can't check.

- AA contrast: the pairs in section 2 are the allowed ones.
- Every control is at least 44px tall, with 8px between targets.
- Focus: a 2px `ring` with a 2px offset on `:focus-visible` (`chrome-ring` on
  dark chrome). Sticky headers and MyPD's tab bar never cover the focused
  control (2.4.11): `scroll-padding` in `src/index.css` keeps it clear.
- Keyboard: every flow works with Tab, Shift+Tab, Enter, Space and Escape. Every
  control is a `<button>` or a link.
- Every input has a visible label. Errors sit under the field and are linked with
  `aria-describedby`.
- Never color alone: risk, status and errors always have text.
- Status that changes during the demo is announced once in a polite live region.
- Never disable zoom.
- No action needs dragging (2.5.7). Anything that can be dragged also works with
  a tap or a click.
- Help sits in the same place on every screen (3.2.6): MyPD's message and call
  buttons in the app bar, the clinic's Messages in the nav.
- A flow never asks for the same information twice (3.3.7). Fill in what the
  user already gave, or let them pick it.
- Sign-in never needs a password, a code to retype or a puzzle (3.3.8). The demo
  signs in with one press.

## 10. Motion

Primitives live in `src/ui/motion.tsx`, `src/ui/motion-utils.ts` and
`src/ui/use-interaction.ts`. Use them; don't hand-roll motion in features.

- **Curves:** `ease-brand` `cubic-bezier(0.23, 1, 0.32, 1)` for things
  arriving, `ease-brand-in-out` for things moving across the screen, and
  `ease-brand-pop` (a slight overshoot) only inside the success pulse. Springs
  (`springs.snappy`, `springs.settle`) for layout. Press 160ms, menus 200ms,
  sheets and reveals 320ms.
- **Only a change the user caused animates.** Lists, numbers and pages don't
  animate when they load or refresh.
- **Interruptible:** use CSS transitions or springs, never fixed keyframes, for
  anything a second press can reverse (disclosures, the expanding form).
- **What may animate:** `transform` and `opacity` by default. Four named
  exceptions, each only on a user-caused moment: `filter: blur` in `IconSwap`
  (an icon crossfades through a 4px blur), `clip-path` in the disclosure
  reveal (a top-down mask), `grid-template-rows` for a disclosure's height, and
  the real size of a form growing from its button, so the card around it grows in
  step and the text never stretches.
- **Expand the same element.** An action that opens a form grows into it
  (Log call becomes the Log call form, starting at the button's own edges), so
  the eye never loses the thing it pressed.
- **Shared elements.** A patient's name keeps one `view-transition-name`
  (`patientTransitionName`) on the clinic home and in the patient panel, so it
  moves between them. Never give two elements on one page the same name.
- **Origin-aware.** Popovers and menus scale from their trigger
  (`origin-(--radix-popover-content-transform-origin)`).
- **Stagger** only content the person just asked to see (a disclosure's
  children, 40ms apart).
- **Success pulse:** one ring pulse on the check of a confirmed save or send
  (`SuccessPulse`), once. Nothing else pulses, glows or shimmers.
- **Rubber band:** horizontal chip rows stretch past their ends and spring
  back (`useRubberBand`). Native scrolling still works; nothing needs a drag.
- **Stage the focus:** while a form is open in a panel, the panel's other
  sections step back to 70% opacity and return on hover or focus.
- `prefers-reduced-motion`: fades and color changes stay; movement, blur,
  masks and staggers drop out.

## 11. Interaction

- **Doherty threshold:** every press answers inside 100ms, and saves that the
  person expects to succeed update the screen at once (optimistic update),
  rolling back with a message if the server says no. Log call and MyPD
  messages work this way.
- **Hover intent:** resting on a row for 120ms prefetches what it opens
  (`useHoverIntent`). Focus counts at once.
- **Debounce:** search-as-you-type waits 150ms after the last key
  (`useDebouncedValue`, built into `Combobox`).
- **Combobox:** `src/ui/combobox.tsx`, the ARIA 1.2 pattern. Arrow keys,
  Enter, Escape.
- **Breadcrumb:** clinic pages start with one (`src/ui/breadcrumb.tsx`). The
  last crumb is the current page and isn't a link.
- **Hit area:** a control that must look small gets `.hit-area`, which grows
  its target to 44 by 44px without moving it.
- **Fitts and Hick:** whole rows are targets; one primary action per view;
  secondary detail sits behind a disclosure.
- **Safe area:** the viewport uses `viewport-fit=cover`; the demo banner and
  MyPD's tab bar pad with `env(safe-area-inset-*)`.
