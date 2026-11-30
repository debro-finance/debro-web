# Design System — institutional website

Status: **visual refinement implemented on `feature/institutional-visual-refresh`; Human Owner visual acceptance pending.**

This document describes how the institutional website consumes the approved DeBro App Design System. It is a visual adaptation, not a shared package and not a redesign. Page composition, sections, copy, illustrations and behaviour remain owned by this repository.

Reference (read-only): `franRappazzini/debro-app` at `124dc04d421ab5112acf8ccacc842c12fa470ed5` (PR #115), especially `app/globals.css`, `components/ui/`, `docs/design-system/README.md` and `docs/brain/PRODUCT_DESIGN.md`.

## Where the tokens live

- `src/app/globals.css` defines the semantic palette, radii and the one shared shadow as Tailwind CSS 4 `@theme` variables.
- Components consume generated utilities such as `bg-surface`, `text-muted`, `border-line-strong`, `rounded-panel`, `outline-focus`.
- `src/components/ui/button.tsx` owns button geometry, variants and states.
- `src/components/ui/field.tsx` owns input geometry, variants and states.
- No raw semantic colours are repeated in component classes.

## Semantic palette

| Role | Token | Value |
| --- | --- | --- |
| Page background | `--color-background` | `#F0F0F2` |
| Primary surface | `--color-surface` | `#FAFAFA` |
| Secondary surface | `--color-surface-secondary` | `#E6E7EB` |
| Institutional navy | `--color-navy` | `#141B3D` |
| Primary text | `--color-ink` | `#202124` |
| Secondary text | `--color-muted` | `#65676F` |
| Strong secondary text | `--color-muted-strong` | `#4A4C55` |
| Subtle border | `--color-line` | `#DDDFE4` |
| Control boundary | `--color-line-strong` | `#767981` |
| Primary action | `--color-navy` | `#141B3D` |
| Action hover | `--color-navy-soft` | `#1E274F` |
| Action active | `--color-navy-deep` | `#101632` |
| Focus | `--color-focus` | `#315FBD` |
| Success / surface | `--color-success` / `--color-success-surface` | `#32674D` / `#D8EBE0` |
| Error / surface | `--color-error` / `--color-error-surface` | `#A33F49` / `#F2DFE1` |
| Neutral hover / active | `--color-hover` / `--color-active` | `#ECECEF` / `#E2E3E7` |
| Control hover | `--color-control-hover` | `#DBDDE2` |
| Disabled background / foreground | `--color-disabled-bg` / `--color-disabled-fg` | `#E6E7EB` / `#6C6E76` |
| Illustrative chart neutral | `--color-chart-neutral` | `#CBD0DC` |

The existing navy sections are intentionally preserved. `--color-navy` therefore remains both the brand anchor and the primary action colour, and `--color-navy-soft` / `--color-navy-deep` provide the approved hover and active states.

## Geometry

| Role | Token | Value |
| --- | --- | --- |
| Input radius | `--radius-input` | `10px` |
| Standard panel radius | `--radius-panel` | `12px` |
| Larger editorial panel radius | `--radius-editorial` | `20px` |
| Action geometry | `rounded-full` | `9999px` |

The shared shadow was reduced to a soft dropdown treatment. Existing custom hero-tile and monogram shadows are preserved because they are part of the approved illustrations, not generic card elevation.

## Buttons

`ButtonLink` and `buttonClasses` share one implementation.

| Variant | Appearance |
| --- | --- |
| `primary` | Navy (`#141B3D`), white text, navy-soft hover, navy-deep active |
| `secondary` | Secondary surface (`#E6E7EB`), primary text, neutral hover/active |
| `light` | White surface, navy text; for existing navy sections |
| `outline-light` | White boundary and text; for existing navy sections |

| Size | Height | Text |
| --- | --- | --- |
| `md` | `44px` | `15px`, weight 600 |
| `lg` | `48px` | `15px`, weight 600 |

All variants use pill geometry, preserve anchor/button semantics, expose visible focus, and disable without changing layout. Header, mobile-menu and waitlist actions reuse the shared classes instead of duplicating styles.

## Inputs

`inputClasses` provides two token-driven variants. The institutional site currently uses `filled` for the waitlist email field; `outlined` is available for future compatible fields without adding a parallel implementation.

| Variant | Treatment |
| --- | --- |
| `filled` | Secondary surface, no surrounding border, accessible 1px bottom boundary (`#767981`), error-coloured boundary when invalid |
| `outlined` | Primary surface with a thin accessible surrounding boundary (`#767981`), error-coloured when invalid |

Both variants use a `10px` radius, `16px` text, muted placeholders, a solid `2px` `#315FBD` focus ring with `1px` offset, and disabled colours. Native input attributes, validation, `aria-invalid`, `aria-describedby` and form contracts are preserved.

## Intentional differences from the app Design System

- **Editorial scale is unchanged.** The website keeps its large responsive headline sizes and section rhythm. The app's compact 32px H1 scale is not applied, because it would change the existing composition.
- **Navy sections remain.** Security, waitlist and footer keep their institutional navy backgrounds. The app's light-only application surface is not used as a replacement.
- **No theme switch.** The site is light-only, matching the app's single active theme. No dark mode, OS-driven theme or persistence was added.
- **No shared package.** Tokens are adapted locally so this repository stays deployable without new dependencies.
- **No speculative components.** Segmented controls, chips, financial text, skeletons and state panels are not copied because the website has no corresponding product surfaces.
- **Custom illustrations are preserved.** The hero orbit, product stories, allocation donut and composition geometry remain. Their colours now reference semantic tokens where practical.
- **Static copy.** Accessibility labels, copy and errors remain in this repository rather than an i18n catalogue.
- **Dark-section focus.** White focus rings are used on navy surfaces because `#315FBD` measures 2.79:1 against `#141B3D`; the light-surface focus ring remains `#315FBD`.

## Accessibility notes

- Text and action pairs use WCAG AA-compliant values. Measured examples: `#202124` on `#F0F0F2` 14.15:1; `#65676F` on `#F0F0F2` 4.96:1; white on `#141B3D` 16.75:1; `#315FBD` on `#FAFAFA` 5.74:1; `#A33F49` on `#F2DFE1` 4.88:1; `#32674D` on `#D8EBE0` 5.30:1.
- The control boundary `#767981` measures 4.17:1 against `#FAFAFA` and 3.52:1 against `#E6E7EB`, above the 3:1 non-text requirement.
- Focus rings are never colour-transitioned on buttons and inputs, so they appear immediately.
- `prefers-reduced-motion` continues to disable animation, transitions and smooth scrolling.
- Native checkbox indicators and existing functional icons are unchanged.
- The three oversized section numerals (`01`, `02`, `03`) are `aria-hidden` watermark decoration at 10% navy. They are intentionally exempt from the WCAG 1.4.3 text-contrast requirement as pure decoration; darkening them to 3:1 would replace the approved editorial composition. Small ordinal and index numerals that convey or accompany information do meet AA.

## Usage

```tsx
import { ButtonLink } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";

<ButtonLink href="#waitlist" size="lg">Join the waitlist</ButtonLink>
<input className={inputClasses({ invalid })} />
```

Use semantic tokens rather than raw hex values when extending a surface. Add a new token only when an existing role cannot express the intent.
