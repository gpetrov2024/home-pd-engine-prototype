---
# DESIGN TOKENS (machine-readable). Assigned to Grace. Filled in by the team after the
# Vantive brand audit and the Figma hero screens. Every value below is a TODO.
# When this changes, update src/index.css to match.
name: Home PD Retention Engine
version: 0.0.0-draft
colors:
  primary: TODO # Vantive brand primary
  primary-foreground: TODO
  background: TODO
  foreground: TODO
  muted: TODO
  muted-foreground: TODO
  border: TODO
  risk-high: TODO # always paired with a text label
  risk-medium: TODO
  risk-ok: TODO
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

Status: this file is currently an empty template. The team will fill in each
section after the Vantive brand review and the Figma hero screens are complete.
As each section is filled in, delete its prompt.

## 1. Brand foundation

_Prompt: What did the Vantive brand audit find? Colors, typeface, logo usage,
photography or illustration style, tone. Link the sources (public site, app
store screenshots). Note anything we can't use (licensed fonts, photos)._

## 2. Color and what each color means

_Prompt: List each token, its value and its single meaning. A color should mean
one thing everywhere (e.g. risk-high is only used for high risk). Check every
text and background pair for WCAG AA contrast._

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

_Prompt: Risk badges, trend charts, tables, the 5-day clock, phase tags. Chart
colors and labeling rules._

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

## Change log

| Date | Change | Agreed by |
| ---- | ------ | --------- |
|      |        |           |
