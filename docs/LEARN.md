# DeBro Learn — editorial content foundation

Status: **Phase 1 infrastructure, Phase 2 Design & UX and Phase 3 initial editorial
content integrated; public release disabled.** The three initial articles are committed as
drafts and the approved editorial-policy copy is rendered in the policy route. The owner
must still approve publication and complete the outstanding contractual review before
Learn is enabled in production. See `docs/LEARN-DESIGN.md` for the implemented layout and
typography.

## Scope

DeBro Learn is an educational library about tokenized assets, investing, financial markets
and blockchain infrastructure. It is not investment advice, a product claim, a market-data
service or a substitute for issuer documentation. Phase 1 delivers the content pipeline,
validation, routes, metadata and tests. It does **not** publish production or fixture
articles and does not link Learn from the public landing page.

## Content layout

Each article is a directory under `content/learn/`:

```text
content/learn/
└── tokenized-assets-explained/
    ├── metadata.json
    └── article.mdx

public/learn/
├── covers/       # 3:2 article cover images (1536x1024 in the initial collection)
├── diagrams/     # in-article diagrams
└── og/           # 1200x630 Open Graph images
```

Directory names and `metadata.slug` must match and use lowercase kebab-case. The slug is
the public route: `/learn/<slug>`. Reserved route names such as `editorial-policy`,
`rss.xml`, `sitemap.xml` and `api` are rejected.

Drafts may declare cover, Open Graph or diagram paths, but the corresponding public files
must not exist until the article is published. Published articles require existing cover
and Open Graph files. This prevents unfinished artwork from being served from `/public`.
Unpublished editorial assets—including drafts and test fixtures—must be stored outside
`public/learn/`, such as in a private working directory or a future editorial asset store.
Only assets referenced by a published article may enter `public/learn/`; symlinks,
unreferenced files and fixture assets are rejected.

## Metadata

`metadata.json` is validated by a strict Zod schema in `src/lib/learn/schema.ts`:

| Field | Rule |
| --- | --- |
| `schemaVersion` | Must be `1` |
| `slug` | 3–80 characters, lowercase kebab-case, unique, not reserved, matches directory |
| `title` | 1–140 characters |
| `description` | Required and meaningful when published; used as the meta description |
| `category` | `Tokenized Assets`, `Investing`, `Financial Markets` or `Blockchain` |
| `type` | `Explainer`, `Guide` or `Comparison` |
| `level` | `Beginner`, `Intermediate` or `Advanced` |
| `author` | `DeBro Editorial` |
| `status` | `draft` or `published` |
| `publishedAt` | ISO `YYYY-MM-DD`; required when published; never in the future |
| `updatedAt` | ISO `YYYY-MM-DD` or `null`; never before `publishedAt` or in the future |
| `coverImage` | Local `/learn/covers/...` file and descriptive alternative text when published |
| `ogImage` | Local `/learn/og/...` file when published |
| `relatedArticles` | Up to six published slugs; no self-reference or duplicates |
| `sources` | At least one verifiable source when published; unique IDs and HTTP(S) URLs |

Unknown fields are rejected. Publication state changes validation: drafts may omit
publication-only fields, while published articles must be complete.

## MDX rules

`article.mdx` is parsed as MDX and validated before Next.js compiles it. The allowed
authoring subset is deliberately narrow:

- Markdown prose, lists, links, images, blockquotes, code blocks and GFM tables.
- `##` and `###` headings only. The page template owns the `h1`. Heading anchors are
  generated automatically from the heading text, so avoid changing published headings
  unless you intend to change their anchors.
- Editorial components: `<KeyTakeaways>`, `<EditorialNote>`, `<Figure />` and
  `<Citation source="..." />`.
- Figures require quoted positive integer `width` and `height` values matching the source
  image dimensions, so intrinsic proportions and layout space are reserved before loading.
- Root-relative links, heading anchors and absolute `http`, `https` or `mailto` links.

Rejected by validation:

- `import` / `export` statements and JavaScript expressions.
- Raw HTML, `<script>`, `<iframe>` and arbitrary JSX or components.
- Event-handler properties, spread attributes and dynamic/expression properties.
- `javascript:`, `data:` and protocol-relative URLs.
- Relative links that do not start with `/` or `#`.
- Images outside `/learn/covers/` or `/learn/diagrams/`, missing alternative text, or
  missing published files.
- Citations whose `source` is not declared in `metadata.json`.
- Internal Learn links to unpublished articles or unknown anchors.

The parser lives in `src/lib/learn/mdx.ts`; the allowlisted components are implemented in
`src/components/learn/editorial.tsx`.

## Table of contents and reading time

The table of contents is derived automatically from `##` and `###` headings. Heading IDs
are deterministic and use the same function in validation and rendering, so anchors match.
Validation rejects duplicate anchors, an `h1`, `h4` or deeper, an `h3` before the first
`h2`, empty headings and headings that collide with generated page anchors such as
`article-sources`.

Reading time is calculated from visible prose at 220 words per minute, rounded up with a
minimum of one minute. Code blocks, raw HTML, image alternative text and expressions are
excluded; headings, lists, tables, key takeaways, editorial notes and figure captions are
included.

## Build pipeline and registry

Only published articles may be imported into routes. `npm run learn:registry` scans
`content/learn/`, validates published slugs and writes
`src/lib/learn/generated-registry.ts` with dynamic imports for published articles only.
Drafts are never added to the registry, so they cannot be bundled into the article route.

The registry is regenerated by `predev`. `prebuild` runs `npm run learn:registry:check`
and fails when the committed registry is stale instead of silently rewriting it.
After changing the published article set, contributors must run
`npm run learn:registry` and commit the exact generated
`src/lib/learn/generated-registry.ts` change.

`next.config.ts` validates the full editorial collection before Next.js compiles any MDX,
including:

- Metadata schema, directory/slug agreement and duplicate slugs.
- Publication dates and draft/public asset rules.
- MDX security and editorial rules.
- Related-article and internal-link targets.
- Generated-registry agreement with the published article set.

The structural validation runs during startup/config loading and before imported MDX is
compiled. It is not a runtime watcher: in local development, restart or rebuild after
editing an article or generated registry if a hot reload does not re-run `next.config.ts`.

## Routes and release gating

| Route | Behavior |
| --- | --- |
| `/learn` | Listing with latest article and remaining published articles |
| `/learn/[slug]` | Static published article; `dynamicParams = false` |
| `/learn/editorial-policy` | Editorial policy |
| `/learn/rss.xml` | RSS 2.0 feed |

Learn readiness is centralized in `src/lib/site.ts`. `LEARN_RELEASE_READY` remains `false`
after Phase 3. Every Learn route returns `404` while Learn is disabled. A local-only preview
can be enabled with `NODE_ENV=development` and `LEARN_DEV_PREVIEW=true`; this cannot enable
Learn in a production build, including Vercel Preview.

Learn is not added to the public header, footer or landing-page navigation. Enabling Learn
is a separate, owner-approved release step that must also add an intentional public entry
point.

## SEO, sitemap and RSS

Learn metadata extends the existing `src/lib/seo.ts` builders rather than adding a parallel
SEO system:

- Canonical URLs use the configured `NEXT_PUBLIC_SITE_URL` origin.
- Learn metadata respects `isIndexable()`; non-production and unapproved deployments stay
  `noindex, nofollow`.
- Article metadata overrides homepage Open Graph/Twitter fields and adds article
  publication/update times.
- Structured data adds `Article` and `BreadcrumbList` to the existing `Organization` and
  `WebSite` graph.
- `/sitemap.xml` includes Learn routes and published articles only when Learn is enabled
  **and** the site is indexable. Drafts and the RSS feed are never listed.
- `/learn/rss.xml` is served only when Learn is enabled **and** the site is indexable. It
  contains published articles only and escapes XML values.

## Initial editorial collection (Phase 3)

Three approved articles are committed as drafts. All use the `Tokenized Assets` category
and the institutional byline `DeBro Editorial`.

| Slug | Title | Type | Level |
| --- | --- | --- | --- |
| `what-are-tokenized-stocks` | What Are Tokenized Stocks? | Explainer | Beginner |
| `tokenized-stocks-vs-traditional-stocks` | Tokenized Stocks vs. Traditional Stocks: What Do You Actually Own? | Comparison | Intermediate |
| `do-tokenized-stocks-pay-dividends` | Do Tokenized Stocks Pay Dividends? | Explainer | Beginner |

Each article ships with an approved 1536x1024 WebP cover (3:2), an original SVG diagram
whose intrinsic dimensions match its `<Figure>` declaration, and a 1200x630 PNG Open Graph
image. Do not regenerate or substitute this artwork.

### Draft content and asset isolation

The three `metadata.json` records remain `status: "draft"` with `publishedAt: null` and
`updatedAt: null`. Their covers, diagrams and Open Graph images are kept outside the
repository in the editorial package's `staged-assets/learn/` directory, not under
`public/learn/`. The validator rejects public assets associated with draft articles and
unreferenced files under `public/learn/`, and the committed generated registry stays empty
while no article is published.

A draft GitHub PR does not provide confidentiality. Do not publish the article text, the
complete editorial package or staged artwork unless the owner accepts that visibility.

### Local visual QA with real content

Use a disposable worktree, never this one:

```bash
QA_DIR="$(mktemp -d /tmp/debro-learn-phase3-qa.XXXXXX)"
git worktree add --detach "$QA_DIR" HEAD
cd "$QA_DIR"
npm ci
# Temporarily set all three records to published with the current UTC date,
# then copy the nine staged assets into public/learn/{covers,diagrams,og}.
npm run learn:registry
LEARN_DEV_PREVIEW=true npm run dev -- --hostname 127.0.0.1 --port 3003
```

Inspect `/learn`, all three article routes and `/learn/editorial-policy` at 320, 390, 768,
1024 and 1440px, including the mobile table of contents, sticky desktop table of contents,
comparison tables, diagrams, related articles and waitlist call to action. Check that no
page scrolls horizontally at the document level. Delete the worktree with
`git worktree remove --force "$QA_DIR"` when finished. Never commit the temporary
publication changes.

### Publication procedure

Publication requires explicit owner approval. In a subsequent approved change:

1. Assign the real publication date and set all three records to `published`.
2. Copy the nine approved assets into `public/learn/`.
3. Run `npm run learn:registry` and commit the generated registry.
4. Enable `LEARN_RELEASE_READY` and add Learn's intentional public entry point.
5. Repeat visual QA, the full check suite and the production route review.
6. Merge to `development`; only the owner merges `development` to `main`.

Do not invent publication dates. If the same date is used for all three articles, the
existing same-date slug sorting decides the featured article; do not add a custom ordering
field. Keep `updatedAt: null` on initial publication.

## Author workflow

1. Create `content/learn/<slug>/metadata.json` and `article.mdx`.
2. Add required cover, Open Graph and diagram assets under `public/learn/` only when the
   article is ready to publish.
3. Use the editorial rules in `docs/EDITORIAL-GUIDELINES.md`.
4. Run `npm run learn:registry` after changing the published set.
5. Run the full checks:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

6. Review the article locally with `LEARN_DEV_PREVIEW=true npm run dev`.
7. Obtain human editorial review before changing `status` to `published`.

Do not add placeholder or fixture articles to the repository. Tests create isolated
temporary fixtures outside `content/learn/`.

## Release gates

- [ ] Owner approves Learn's public entry point and visual design.
- [ ] Initial articles complete human editorial, factual, risk and accessibility review.
- [ ] Outstanding issuer-contract review (base prospectus, supplements and final terms) is
      resolved, or the owner explicitly accepts the documented limitation.
- [ ] Editorial contact address and integration disclosures are confirmed by the owner.
- [ ] `LEARN_RELEASE_READY` is changed only in an owner-approved release PR.
- [ ] Learn is linked from the public site only in that release PR.
- [ ] Indexing remains gated by `SITE_INDEXABLE=true` **and** `VERCEL_ENV=production`.
- [ ] Sitemap and RSS are verified on an approved production deployment.
