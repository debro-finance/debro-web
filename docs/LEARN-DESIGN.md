# DeBro Learn — Design & UX

Status: **Phase 2 implementation complete; owner visual approval pending.**

## Shared system

Learn uses the institutional header, footer, Container, ButtonLink, Logo, BrandIcon,
Inter Variable typography and semantic Tailwind tokens in `src/app/globals.css`.
Learn has no independent logo or parallel design system.

## Release exposure

Public Learn navigation and routes remain controlled by `LEARN_RELEASE_READY` and
`isLearnEnabled()`. `LEARN_RELEASE_READY` remains `false`. A local development preview
requires `NODE_ENV=development` and `LEARN_DEV_PREVIEW=true`; preview and production
builds cannot enable Learn through that mechanism.

## Index layout

- Editorial hero: 80px top / 64px bottom desktop, 48px top / 40px bottom mobile.
- Hero headline: 56px desktop, 44px tablet, 36px mobile.
- Latest article: 55% image / 45% text on desktop, with a 3:2 image.
- Article rows: 27–30% thumbnail at desktop, horizontal thin separators.
- Mobile rows: article text on the left and a 80–96px square thumbnail on the right.
- Waitlist CTA: navy editorial panel with the existing light button variant.

## Article layout

- Desktop H1: 48px; tablet: 40px; mobile: 32px.
- Cover: approximately 2.8:1 desktop and 2.4:1 mobile.
- Reading layout at 1024px and above: 208px table of contents, 48px gap and a 720px
  maximum reading column.
- Below 1024px: native mobile disclosure table of contents above the article.
- Sticky desktop table of contents tracks validated H2/H3 heading anchors.
- Article prose uses 17px/1.75 line height desktop and 16px/1.75 line height mobile.

## Article components

Metadata uses category/type text, a neutral difficulty bar, and reading time.
KeyTakeaways use the secondary surface; EditorialNote uses a thin navy left border.
Tables scroll inside a contained region. Figures preserve source aspect ratios through
containment. Citations link to stable source entries.

## Local visual preview

The production registry must remain empty and Learn must remain disabled. For an isolated
visual review, create temporary articles and assets outside the committed production
configuration, then run the existing registry and Next development server:

```bash
LEARN_DEV_PREVIEW=true npm run dev
```

Temporary content and assets must be removed before building or committing the final branch.
No permanent fixture route or public fixture asset is part of Phase 2.
