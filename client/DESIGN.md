---
name: Wealth Manager
description: A private, dark violet ledger: glass cards over a deep violet-to-black field, one gradient pill for the current action, large tabular figures.
colors:
  violet: "#8b5cf6"
  violet-light: "#a78bfa"
  violet-deep: "#7c4dff"
  violet-button-top: "#9164ff"
  violet-button-bottom: "#7a4af0"
  mint: "#4cd9a0"
  coral: "#ff7b8a"
  amber: "#f2b04a"
  sky: "#8fb4ff"
  ink: "#0b0614"
  surface: "#150f22"
  dialog-surface: "#1a1229"
  text: "#f4f0fb"
  text-muted: "#a9a1bd"
  slice-neutral: "#6b6485"
typography:
  display:
    fontFamily: "Inter Variable, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter Variable, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Inter Variable, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.6
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter Variable, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter Variable, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.08em"
rounded:
  field: "14px"
  card: "24px"
  base: "16px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.violet-button-top}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
  button-primary-hover:
    backgroundColor: "{colors.violet-deep}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
  dialog:
    backgroundColor: "{colors.dialog-surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
  input:
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
  nav-pill-current:
    backgroundColor: "{colors.violet-button-top}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
  nav-pill:
    textColor: "{colors.text-muted}"
    rounded: "{rounded.pill}"
---

# Design System: Wealth Manager

## Overview

**Creative North Star: "The Night Ledger"**

A private ledger read after dark. The screen is a deep violet field fading to near-black, and everything sits on it as translucent glass. The figures are the subject: the net-worth total is the largest thing on the page, set tight and tabular, and the violet light in the system exists to lead the eye to it and to whatever is current. Chrome recedes. Nothing animates for its own sake, and every motion has a reduced-motion fallback to the final state.

The mood is calm, soft and confident, not austere. Shapes are generously rounded (pill buttons, 24px cards, 14px fields), borders are hairlines, and color is rationed: violet for identity and the current action, four signal hues (mint, coral, amber, sky) for meaning. It is a dashboard read in a quick glance on a phone, so density is moderate on the dashboard and higher in the admin tables, and a hide-amounts mode masks every figure with `••••`.

Dark is the only theme. The look depends on the gradient behind the glass, so there is no light scheme.

**Key Characteristics:**
- Violet-to-black backdrop, fixed behind scrolling content.
- Translucent glass cards with a hairline border and a violet glow along the top edge.
- One gradient pill marks the current or primary action; everything else is quiet.
- Large, tight-tracked, tabular figures; the total counts up on load.
- Four signal colors carry meaning (gain, owed, caution, info), never decoration.
- Soft rounded geometry throughout.

## Colors

A single violet identity over a violet-tinted near-black, plus four signal hues used only for meaning.

### Primary
- **Night Violet** (#8b5cf6): The MUI primary. Focus rings, links, selected states, the area under the chart line.
- **Lilac Glow** (#a78bfa): The light end of the identity. Crypto's category color, the first donut slice, the logo's gradient start, `primary.light`.
- **Electric Violet** (#7c4dff): The deep end. Button hover bottom, the second donut slice, the logo's inner dot.
- **Pill Violet** (#9164ff to #7a4af0): The two stops of the primary gradient pill (top to bottom).

### Secondary (signal colors)
- **Gain Mint** (#4cd9a0): Positive change, gains, "available" holdings, the stocks category.
- **Owed Coral** (#ff7b8a): Errors, negative values, debt and losses. A negative figure is coral, never parentheses.
- **Caution Amber** (#f2b04a): Warnings, stale values, near-due loans. Locked holdings use a slightly yellower amber (#f0b429), at-loss uses orange (#ff9f43), borrowed uses a red (#ff6b6b) in the status key.
- **Info Sky** (#8fb4ff): Informational states. The cash category and a donut slice use a brighter sky (#5eb5ff).

### Neutral
- **Ink Violet** (#0b0614): Page background and `theme-color`. The backdrop is a radial gradient from #4b2b8f at the top edge through #22123f to this ink.
- **Glass Surface** (#150f22): Base paper color; cards render it at 72% opacity.
- **Dialog Surface** (#1a1229): Dialog paper, slightly lifted from cards.
- **Moonlit White** (#f4f0fb): Primary text, a violet-tinted off-white.
- **Dusk Gray** (#a9a1bd): Secondary text, captions, table headers, inactive nav.
- **Slate Violet** (#6b6485): The neutral donut slice ("other").
- **Hairline** (rgba(255, 255, 255, 0.09)): Dividers and card borders.

### Named Rules
**The Meaning-Only Color Rule.** Mint, coral, amber and sky carry meaning (gain, owed, caution, info, and the fixed category and status keys). They are never used to decorate. Violet is the only decorative hue.

**The One Pill Rule.** The gradient pill marks exactly one thing per context: the primary action in a form, or the current page in the nav. If two pills compete, one is wrong.

## Typography

**Display Font:** Inter Variable (with system-ui, -apple-system, Segoe UI, Roboto, sans-serif)
**Body Font:** Inter Variable (same stack)
**Label/Mono Font:** Inter Variable; there is no mono face, figures use tabular numerals instead.

**Character:** One neutral, highly legible family carries the whole system. Hierarchy comes from weight and size, not from a second typeface. Figures are tabular so columns and counting totals never jitter.

### Hierarchy
- **Display** (700, 40px on phones / 56px from `sm`, 1.1, -0.03em): The net-worth total only.
- **Figure** (700, 26px, -0.02em, tabular): Category card values. Coral when negative.
- **Headline** (700, 1.5rem, -0.015em): Page titles (MUI `h5`).
- **Title** (650, 1.25rem, -0.01em): Section and card titles (MUI `h6`); `subtitle1` is 650.
- **Body** (400, 1rem, 1.5): Running text and table cells. Secondary lines use `text.secondary`.
- **Label** (600, 12px, 0.08em, uppercase): Card overlines and table headers (headers 0.04em).

### Named Rules
**The Tabular Figures Rule.** Every monetary or percentage value uses `font-variant-numeric: tabular-nums`. Columns align and counting animations never shift layout.

**The Real Figure Rule.** A counting number is `aria-hidden`; a visually hidden copy carries the real value for screen readers. Never announce intermediate digits.

## Layout

A single centered container (MUI `lg`, 1200px) with 24px vertical padding on phones and 32px from `sm`. The dashboard stacks: header total with currency toggle and hide-amounts control, the evolution chart, category cards in a responsive grid, allocation (donut plus list), then the holdings breakdown table grouped by status and type.

The phone is the primary glance device. Below `sm`, the top navigation is replaced by a floating pill tab bar fixed 16px from the bottom, centered, with only the current page showing its label; the container reserves 96px of bottom padding so content never hides behind it. Table columns of secondary importance are hidden below `sm`. Spacing follows the MUI 8px scale (cards use 20px padding, page rhythm in 8, 12, 16, 24, 32).

### Named Rules
**The Glance First Rule.** The total and its change are readable without scrolling on a phone. Anything that needs analysis lives one scroll or one tap deeper.

## Elevation & Depth

Depth is tonal and translucent, not shadowed. Cards are 72%-opaque glass with a 14px backdrop blur, a hairline border and a vertical gradient that puts a violet glow (16% opacity) along the top edge fading to near-transparent by the middle. The app bar is 55% ink with an 18px blur and a hairline bottom border. Shadows exist only as a response (card hover) and for the one floating element (the phone tab bar).

### Shadow Vocabulary
- **Hover Lift** (`transform: translateY(-3px)` with `box-shadow: 0 10px 28px -14px <category color>`): A card's response to hover; the border also takes the category color. Disabled under reduced motion.
- **Floating Bar** (`box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5)`): The phone tab bar only.
- **Pill Highlight** (`box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28)`): A top inner highlight on gradient pills.

### Named Rules
**The Flat-Until-Touched Rule.** Surfaces carry no drop shadow at rest. A shadow means the element is responding to the user or floating above content.

## Shapes

Soft and rounded, with one deliberate scale: 999px pills for every button, toggle and nav entry; 24px for cards and dialogs; 14px for text fields; 16px as the base `shape.borderRadius` for everything else (menus, small surfaces). Borders are 1px hairlines at 9% white. Card category accents are a 3px edge bar on the left in the category color; progress bars are 6px tall with fully rounded ends.

## Components

### Buttons
- **Shape:** Pill (999px), no text transform, weight 600.
- **Primary (contained):** Vertical gradient from Pill Violet top (#9164ff) to bottom (#7a4af0), white text, an inset 1px highlight at the top. No elevation.
- **Hover / Focus:** Gradient shifts to #a074ff over Electric Violet (#7c4dff). Disabled drops the gradient.
- **Secondary / Ghost:** MUI outlined and text variants keep the pill shape; icon buttons sit on a 6% white circle that goes to 12% on hover.

### Toggle group (currency, grouping)
- A 5% white pill track with 3px padding. The selected segment is the gradient pill with white text; unselected segments are Dusk Gray.

### Cards / Containers
- **Corner Style:** 24px.
- **Background:** 72% Glass Surface with a violet-to-clear top gradient, blurred 14px.
- **Border:** 1px hairline.
- **Internal Padding:** 20px.
- **Shadow Strategy:** none at rest; see Flat-Until-Touched.

### Inputs / Fields
- **Style:** 14px radius, 4% white fill, MUI outlined stroke.
- **Focus:** Night Violet outline (MUI default focus treatment).
- **Error:** Owed Coral stroke and helper text. Disabled fields dim.

### Navigation
- **Style:** A row of pills. The current page, or the group that contains it, is the gradient pill; others are Dusk Gray text that goes white with a 7% white wash on hover. Groups open a menu; below `sm` the bar floats at the bottom and only the current entry keeps its label.
- **App bar:** 55% ink glass, 18px blur, hairline bottom border, logo and name at left, settings and log-out icon buttons at right.

### Category card (signature)
- A glass card with a 3px left edge in the category's color, an overline label, a 26px tabular figure that counts up, a caption with holding count and share, and a 6px bar that fills from the left in the category color. Staggered entrance (90ms per card), lift on hover.

### Evolution chart and donut
- Recharts, violet line over a violet area fade, with Lilac Glow, Electric Violet, Gain Mint, Sky and Slate Violet as the donut slices in that order. Hidden-amounts mode masks axis and tooltip figures.

### Logo
- A rounded-square violet gradient (#a78bfa to #5b2fd1) holding a white rising line with a dot at its end. Used in the app bar, favicon and PWA icons.

## Do's and Don'ts

### Do:
- **Do** keep the violet-to-black backdrop fixed behind scrolling content, and put every panel on translucent glass.
- **Do** use the gradient pill for exactly one thing per context: the primary action or the current page.
- **Do** set every figure in tabular numerals, and show negative values in Owed Coral.
- **Do** give a counting number an `aria-hidden` visual copy and a screen-reader copy with the real value.
- **Do** honor `prefers-reduced-motion` by rendering the final state with no entrance, count-up or hover lift.
- **Do** route every monetary value through the hide-amounts mask so a glance in public never leaks a figure.
- **Do** mark stale values visibly instead of showing them as fresh.

### Don't:
- **Don't** add a light theme; the look depends on the gradient behind the glass.
- **Don't** use mint, coral, amber or sky as decoration; they carry meaning only.
- **Don't** put a drop shadow on a surface at rest.
- **Don't** introduce a second typeface or a monospace face for figures.
- **Don't** show a zero where a value is missing or unpriced; show the absence.
- **Don't** announce intermediate digits of a counting figure to assistive tech.
