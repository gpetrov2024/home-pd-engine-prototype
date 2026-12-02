---
# DESIGN TOKENS (machine-readable). Assigned to Grace. Filled in by the team after the
# Vantive brand audit and the Figma hero screens. Colors are set; the rest is TODO.
# When this changes, update src/index.css to match.
name: Home PD Retention Engine
version: 0.2.0-draft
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
  primary-foreground: '#ffffff'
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
  palette-sage-mist: '#a9b8b0'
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
  font-family: TODO # closest free Google Font if Vantive's typeface is licensed
  scale: TODO # e.g. 12 / 14 / 16 / 20 / 24 / 32
spacing:
  base: TODO # e.g. 4px grid
radius: TODO
shadow: TODO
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

Status: sections 1 and 2 (brand and color) are filled in. The other sections
are still prompts. The team fills them in after the Figma hero screens are
complete, and deletes each prompt as its section is written.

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

| Mark             | Shape                                                  | Figma component   | Where it goes                                   |
| ---------------- | ------------------------------------------------------ | ----------------- | ----------------------------------------------- |
| Vantive V        | The single three-part V from the logo                  | `Brand/Vantive V` | Top-left home mark on every app, nowhere else   |
| Forward chevrons | The same V rotated to point forward, repeated 3 times  | `Icon/Forward`    | Forward-action buttons and flow arrows          |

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

There are two themes, light and dark, and every screen supports both. Users
choose System, Light or Dark in the header (System follows the device
setting). The dark theme is designed separately, not an inverted light theme:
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

### Contrast (WCAG AA)

Checked with the WCAG 2.x formula. Body text needs 4.5:1; large text and
control edges need 3:1.

| Pair                                      | Ratio  | Use                                        |
| ----------------------------------------- | ------ | ------------------------------------------ |
| `foreground` on `background`              | 16.4:1 | Body text                                  |
| `foreground` on `simulated`               | 15.8:1 | Demo banner                                |
| `muted-foreground` on `background`        | 9.3:1  | Secondary text                             |
| `muted-foreground` on `muted`             | 8.6:1  | Text on sage panels                        |
| `primary` on `background`                 | 9.6:1  | Links, focus ring                          |
| `primary-foreground` on `primary`         | 9.6:1  | Primary button                             |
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

| Pair (dark)                               | Ratio  | Use                     |
| ----------------------------------------- | ------ | ----------------------- |
| `foreground` on `background`              | 15.1:1 | Body text               |
| `foreground` on `card`                    | 13.1:1 | Text on cards           |
| `muted-foreground` on `background`        | 8.0:1  | Secondary text          |
| `muted-foreground` on `popover`           | 6.1:1  | Secondary text in menus |
| `primary` on `background`                 | 8.1:1  | Links, focus ring       |
| `primary` on `card`                       | 7.0:1  | Links on cards          |
| `primary-foreground` on `primary`         | 8.1:1  | Primary button          |
| `selected-foreground` on `selected`       | 7.9:1  | Selected item           |
| `foreground` on `simulated`               | 14.2:1 | Demo banner             |
| `chrome-foreground` on `chrome`           | 17.7:1 | Dark chrome text        |
| `risk-high` on `risk-high-surface`        | 7.6:1  | High-risk badge         |
| `risk-high` on `card`                     | 7.1:1  | High-risk text          |
| `risk-medium` on `risk-medium-surface`    | 8.3:1  | Watch badge             |
| `risk-ok` on `risk-ok-surface`            | 7.3:1  | On-track badge          |
| `destructive-foreground` on `destructive` | 8.1:1  | Destructive button      |
| `input` on `background`                   | 4.4:1  | Input borders           |
| `input` on `card`                         | 3.8:1  | Input borders on cards  |
| `border` on `background`                  | 1.6:1  | Dividers only           |

In dark, `primary` text on `selected` is 4.2:1, which is another reason
selected items use `selected-foreground`, not plum.

## 3. Typography

_Prompt: Font family, size scale, weights, line heights. Which size is used for
what (page title, section heading, body, caption, table)._

## 4. Layout and spacing

_Prompt: Grid, spacing scale, page widths. Every screen must fit any width from
320px to a large desktop without sideways scrolling. The patient app is designed
phone-first (390px), and the clinic, Vantive and presenter screens are designed
desktop-first (1440px). Describe how layouts adjust between those widths, for
example which content stacks, wraps or collapses._

## 5. Components

_Prompt: For each shared component (button, input, card, table, badge, alert,
dialog, navigation), its variants and when to use each. Note which shadcn/ui
component it's built on._

## 6. States

_Prompt: How loading, empty, error, success and "simulated/sync delay" states
look and read. Every screen must design all of them._

## 7. Data display

Chart colors are set: risk follows section 2, and charts of a patient's own
trends use forest `#105742` for the main line, with sage `#cddfd7` for ranges
and gridlines. Red, amber and plum are never chart series colors.

_Prompt (still open): Risk badge layout, trend chart labels, tables, the
5-day clock, phase tags._

## 8. Content and tone

_Prompt: Voice for patients (plain language, calm, roughly 6th to 8th grade
reading level, no blame) versus clinicians (precise, scannable). Words we always
use and never use. Recommendations are worded as suggestions._

## 9. Accessibility minimums

_Prompt: WCAG AA contrast, 44px tap targets on patient screens, focus states,
keyboard use, labels, never color alone._

## 10. Motion

_Prompt: When things animate (a new flag arriving, a task closing) and how
fast. Respect reduced-motion settings._
