# Institutional visual refresh — evidence

Visual-only adaptation of the institutional website to the approved DeBro App Design System.

- Base branch: `development`
- Base SHA: `5143fc7531a31e95241a2070afbac13cba8b2ec0`
- Feature branch: `feature/institutional-visual-refresh`
- Reference (read-only): `franRappazzini/debro-app` at `124dc04d421ab5112acf8ccacc842c12fa470ed5`

## Method

- Baseline: detached worktree at the base SHA, production build (`next build` + `next start`).
- After: feature branch, production build (`next build` + `next start`).
- Browser: Chromium 1255 through Playwright, device scale factor 1, no reduced-motion preference unless noted.
- Widths: 1440, 1024, 768, 390 and 320 CSS px.
- Full-page and focused captures use the same selectors and scroll positions before and after.
- Waitlist state images use production builds with `WAITLIST_ENABLED=true`; `/api/waitlist` was mocked in the browser for loading, server-error and success. No request reached a database and no subscriber data was created.

## Screenshot index

Baseline: [`baseline/`](./baseline)

After: [`after/`](./after)

Representative full-page comparisons:

| Viewport | Before | After |
| --- | --- | --- |
| 1440 | [before-1440-full.png](./baseline/before-1440-full.png) | [after-1440-full.png](./after/after-1440-full.png) |
| 1024 | [before-1024-full.png](./baseline/before-1024-full.png) | [after-1024-full.png](./after/after-1024-full.png) |
| 768 | [before-768-full.png](./baseline/before-768-full.png) | [after-768-full.png](./after/after-768-full.png) |
| 390 | [before-390-full.png](./baseline/before-390-full.png) | [after-390-full.png](./after/after-390-full.png) |
| 320 | [before-320-full.png](./baseline/before-320-full.png) | [after-320-full.png](./after/after-320-full.png) |

Focused captures exist at every width for `header`, `hero`, `how-it-works`, `faq`, `waitlist`, `footer`, `focus-cta` and `faq-open`. Mobile-menu captures exist at 390.

Waitlist states exist at 1440 and 390 for `idle-enabled`, `input-focus`, `error-email`, `error-consent`, `error-server`, `loading` and `success`.

The allocation donut is revealed by an `IntersectionObserver`, so a section capture can show the track before the arcs animate in. [`after-1440-donut-in-view.png`](./after/after-1440-donut-in-view.png) records the in-view state; computed arcs resolve to `#141B3D`, `#315FBD`, `#CBD0DC` and the `#DDDFE4` track.

## Layout measurements

`scrollWidth` equals `innerWidth` at every tested width in both states, so there is no horizontal overflow.

| Viewport | Before document height | After document height |
| --- | --- | --- |
| 1440 | 7484 px | 7484 px |
| 1024 | 7056 px | 7056 px |
| 768 | 8762 px | 8762 px |
| 390 | 8823 px | 8822 px |
| 320 | 9502 px | 9501 px |

The one-pixel mobile difference is the header CTA geometry (44 px pill replacing the previous 40 px control); it does not change section order or content distribution.

## Contrast verification

Measured with the WCAG relative-luminance formula.

| Pair | Ratio | Result |
| --- | --- | --- |
| `#202124` on `#F0F0F2` | 14.15:1 | AA |
| `#65676F` on `#F0F0F2` | 4.96:1 | AA |
| `#65676F` on `#FAFAFA` | 5.40:1 | AA |
| `#65676F` on `#E6E7EB` | 4.56:1 | AA |
| `#FFFFFF` on `#141B3D` | 16.75:1 | AA |
| `#315FBD` on `#FAFAFA` | 5.74:1 | AA |
| `#767981` on `#FAFAFA` (non-text) | 4.17:1 | AA |
| `#767981` on `#E6E7EB` (non-text) | 3.52:1 | AA |
| `#A33F49` on `#F2DFE1` | 4.88:1 | AA |
| `#32674D` on `#D8EBE0` | 5.30:1 | AA |
| `#141B3D` on `#E6E7EB` | 13.55:1 | AA |

White focus rings are used on navy sections because `#315FBD` measures 2.79:1 against `#141B3D`.

## Automated accessibility scan

axe-core 4.10.2, WCAG 2.0/2.1/2.2 A–AA tags.

- Home at 1440 and 390: three `color-contrast` nodes, all on the same `aria-hidden` oversized section numerals (`01`, `02`, `03`) rendered at `text-navy/[0.10]` (1.21:1). These are pure decoration (watermark numerals), convey no information, and are exempt from the WCAG 1.4.3 contrast requirement. They were intentionally preserved rather than darkened, which would remove the approved editorial composition.
- `/waitlist-privacy` at 1440: no violations after making the inline `privacy@debro.finance` link persistently underlined.
- One pre-existing `aria-prohibited-attr` incomplete remains on `<sup aria-label="Geographic eligibility may vary">`; it is not reported as a violation and was outside this visual scope.

Additional checks:

- Keyboard focus rings: 2 px, `#315FBD` on light surfaces, white on navy; buttons and inputs do not animate the ring colour.
- Input focus was re-probed after review: `outline-style: solid`, `outline-width: 2px`, `outline-color: rgb(49, 95, 189)`, `outline-offset: 1px` on `:focus-visible`.
- Reduced motion: media query matched, `scroll-behavior: auto`, hero lift and orbit animations resolve to `none`.
- CTA destinations unchanged: header/hero/FAQ/footer waitlist CTAs target `#waitlist`; “See how it works” targets `#how-it-works`; privacy links target `/waitlist-privacy`.
- Native checkbox indicators and existing functional icons unchanged.

## Independent review remediation

The independent code/architecture review found one blocking regression and two portability improvements. All were addressed before final revalidation:

1. **Input focus ring (blocking).** `focus:outline-none` set Tailwind's shared `--tw-outline-style` to `none`, suppressing the 2 px focus outline even on `:focus-visible`. The class was removed and `focus-visible:outline-solid` added. The ring now renders and states were recaptured.
2. **SVG token strokes.** Donut track and arc strokes moved from SVG presentation attributes to the `style` object so `var(--color-*)` resolves consistently outside Chromium. In-view rendering was re-verified.
3. **Decorative ordinals.** The small Invest step numerals are now `aria-hidden` (the ordered list already conveys order), and their colour plus the Security numerals were raised to pass AA where doing so does not alter the approved composition. The three oversized watermark numerals remain a documented, exempt decorative case.

## Quality gates

| Check | Command | Result |
| --- | --- | --- |
| Install | `npm ci` (dev dependencies included) | Pass |
| Lint | `npm run lint` | Pass |
| Typecheck | `npm run typecheck` | Pass |
| Unit tests | `npm test` | 80 passed (12 files) |
| Production build | `DATABASE_URL= WAITLIST_ENABLED=false npm run build` | Pass |
| DB integration | `TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:5432/debro_test npm run test:db` | 8 passed (1 file) |
| Migration | `DATABASE_URL=…debro_test npm run db:migrate` | Pass |
| Whitespace | `git diff --check` | Pass |

The local agent shell exports `NODE_ENV=production`; dependencies were installed with `NODE_ENV=development npm ci --include=dev` so devDependencies were present. CI runs `npm ci` without that override.

## Limitations

- Browser verification used Chromium only. Safari and Firefox were not available.
- Lighthouse was not rerun; the previous site QA record remains the last Lighthouse baseline.
- The decorative watermark numerals noted above remain an intentional exempt contrast case.
- The `aria-prohibited-attr` incomplete on the pre-existing `<sup>` was not changed to keep this task visual-only.
- Waitlist state images use mocked API responses; they validate visual states, not persistence. Persistence is covered by the integration suite against the disposable local database.
- Production deployment and Vercel preview verification remain owner-gated.
