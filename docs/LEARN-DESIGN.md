# DeBro Learn — Design & UX

Status: **Phase 2 implementation complete; Phase 3 release preparation in draft PR #36;
owner visual approval of the public entry point pending.**

## Shared system

Learn uses the institutional header, footer, Container, ButtonLink, Logo, BrandIcon,
Inter Variable typography and semantic Tailwind tokens in `src/app/globals.css`.
Learn has no independent logo or parallel design system.

## Release exposure

Public Learn navigation and routes are controlled by `LEARN_RELEASE_READY` and
`isLearnEnabled()`. The release gate is enabled in the Phase 3 release-preparation PR, so
Learn appears in the institutional header, mobile navigation and footer. Public availability
still depends on the owner's merge into `main` and an approved production deployment. In
local development, `LEARN_DEV_PREVIEW=true` can enable the routes when the gate is off; it
can never enable Learn in a production build, including Vercel Preview.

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
Tables scroll inside a contained region. Figures require intrinsic pixel dimensions and use
responsive containment, preserving their aspect ratio without cropping. Citations link to
stable source entries. Copy-link feedback wraps inside the viewport and stays above adjacent
media at narrow widths.

## Local visual preview

The committed production registry remains empty and Learn remains disabled. The fixture generator lives under `tests/fixtures/learn-preview`, not in production content. The following
commands create a disposable Git worktree, copy fixture articles into that worktree, and
generate temporary images only under its `public/learn/` directory. They do not modify this
worktree or its registry/assets:

```bash
PREVIEW_DIR="$(mktemp -d /tmp/debro-learn-preview.XXXXXX)"
git worktree add --detach "$PREVIEW_DIR" HEAD
cd "$PREVIEW_DIR"
npm ci
node "$PREVIEW_DIR/tests/fixtures/learn-preview/create-preview.mjs" "$PREVIEW_DIR"
npm run learn:registry
LEARN_DEV_PREVIEW=true npm run dev -- --hostname 127.0.0.1 --port 3003
```

Open `http://127.0.0.1:3003/learn` and
`http://127.0.0.1:3003/learn/tokenized-assets-explained`. The long fixture includes headings,
a nested TOC, a table, a portrait/landscape-capable technical figure, citations, policy and
waitlist links, and two related summaries. Use the browser responsive inspector at 320, 375,
390, 768, 1024, 1280 and 1440px, plus intermediate widths. Check the TOC while scrolling
down and back up, and expand its native disclosure below 1024px.

After stopping the dev server, remove the disposable worktree with
`git worktree remove --force "$PREVIEW_DIR"`. No temporary article, generated asset or
fixture route should be copied into the production worktree.

For visual QA against the real Phase 3 collection, use the isolated worktree procedure in
`docs/LEARN.md` instead of the fixture generator. It temporarily publishes the three drafts
inside its own worktree and never commits that state.
