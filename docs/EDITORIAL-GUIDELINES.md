# DeBro Learn — editorial guidelines

Status: **Phase 1 guidance.** Applies to all Learn articles and must be read with
`docs/LEARN.md`.

## Purpose and audience

DeBro Learn helps readers understand tokenized assets, investing, financial markets and
blockchain infrastructure. Assume an intelligent reader who may be new to tokenization but
does not want marketing language. Explain terms before relying on them, distinguish
economic exposure from legal ownership, and state clearly when a detail depends on an
issuer, product, jurisdiction or wallet configuration.

Learn content is educational. It is not investment, legal, tax or accounting advice, and it
is not an offer to buy or sell a financial instrument.

## Provider-neutral education

- Explain general financial concepts objectively and independently of specific providers.
- Use technologies and providers relevant to DeBro's existing or planned integrations as
  concrete examples when they improve understanding. Current examples include xStocks,
  Solana, Jupiter and DeBro Direct.
- Mention unrelated providers only briefly when educationally necessary.
- Do not dedicate substantial sections to the technical implementation of products DeBro
  does not integrate unless the article is explicitly intended to compare providers.
- A reference to a provider is not an endorsement. Do not invent commercial partnerships,
  endorsements, product availability or integration status.
- Disclose relevant commercial relationships and integrations where appropriate, and keep
  the explanation balanced rather than promotional.

## Voice and structure

- Write in clear, neutral English. Prefer short sentences and concrete examples.
- Lead with the reader's question, then explain the mechanism, the limits and the risks.
- Use `##` for major sections and `###` for supporting detail. Do not use an `h1`; the page
  template supplies the title. Heading anchors are generated automatically from the
  heading text, so keep published headings stable when links depend on them.
- Keep paragraphs focused. Use lists and GFM tables when they improve comparison, not as a
  substitute for explanation.
- Use `<KeyTakeaways>` for a short summary and `<EditorialNote>` for a qualification or
  disclosure. Do not overuse either component.
- Use `<Figure />` for diagrams with descriptive alternative text, quoted intrinsic `width`
  and `height` values, and an optional caption.
- Use `<Citation source="..." />` for claims that depend on an external source.

## Claims and sourcing

- Prefer primary sources: issuer documentation, prospectuses, product terms, regulatory
  filings, official statistics and recognized market references.
- Every published article needs at least one source in `metadata.json`. Add a source for
  each material factual claim that is not general knowledge.
- Cite the specific document, not a homepage, whenever possible. Record an access date.
- Do not generalize one issuer's terms across the market. Say "this product's terms
  provide..." rather than "tokenized assets provide...".
- When describing issuer-specific rights, collateral or income treatment, cite the
  applicable prospectus and the product-specific Final Terms. One product's Final Terms do
  not establish the contractual terms of every product in a collection.
- Distinguish:
  - economic exposure from direct legal ownership;
  - token transferability from redemption rights;
  - availability in a jurisdiction from regulatory approval;
  - a token's market price from the underlying asset's value;
  - planned product capabilities from launched capabilities.
- Do not claim guaranteed returns, safety, liquidity, regulatory approval, audits,
  insurance, universal access or uninterrupted service without specific substantiation.
- Do not present hypothetical performance, fabricated portfolio data or invented prices.

## Risk and disclosure

Explain the relevant risks in the article, not only in the footer. Depending on the topic,
cover market risk, issuer and counterparty risk, liquidity risk, custody and wallet risk,
smart-contract and infrastructure risk, transfer restrictions, currency risk, tax treatment
and jurisdictional eligibility. Qualify risks that vary by product or jurisdiction.

Do not use fear-based or promotional framing. A balanced article should make both the
benefits and the limitations understandable.

## Citations, links and components

- Citation IDs must be lowercase kebab-case and unique within the article.
- Every `<Citation source="...">` must match a source in `metadata.json`.
- Internal links must use root-relative paths such as `/learn/another-article` or heading
  anchors such as `#why-structure-matters`. They must resolve to published content.
- External links must use `http://` or `https://`; `mailto:` is allowed for contact links.
- Do not use raw HTML, scripts, iframes, imports, exports, JavaScript expressions, event
  handlers or arbitrary components. The MDX validator rejects them.
- Images must live under `/learn/covers/` or `/learn/diagrams/`, include alternative text,
  and exist before publication. Open Graph images live under `/learn/og/`.

## Metadata quality

- `title`: specific and readable, not clickbait. It should make sense without the site name.
- `description`: one or two sentences that explain the reader's takeaway; used for search
  and social previews.
- `category`, `type` and `level`: choose the closest fit; do not invent new values.
- `publishedAt`: the first public date. `updatedAt`: only for meaningful revisions.
- `relatedArticles`: link only to published articles that genuinely help the reader.
- Cover alternative text: describe the image's purpose, not its file name.

## Review and updates

Every article requires human editorial review before publication. Review should check:

- factual accuracy and source quality;
- claim qualification and risk disclosure;
- issuer-specific versus general statements;
- internal links, citations and anchors;
- heading hierarchy, table of contents and reading time;
- alternative text, table structure and readable link text;
- metadata, canonical route and Open Graph image;
- consistency with this document and `docs/LEARN.md`.

Review general educational content approximately every six months, and sooner when an
issuer, regulatory or product change is material. Record meaningful revisions in
`updatedAt`. Corrections should be specific, traceable and reviewed before publication.

## Prohibited content

- Investment recommendations, price predictions or target prices.
- Fabricated data, sources, quotes, audits, partnerships or regulatory status.
- Claims that a token is the same as direct share ownership unless the structure supports
  that statement.
- Discriminatory, harassing or misleading content.
- Personal data, subscriber emails or confidential business information.
- Placeholder or fixture articles in the production content directory.

## Pre-publication checklist

- [ ] Slug matches the directory and is not reserved.
- [ ] Metadata validates and publication fields are complete.
- [ ] Cover and Open Graph assets exist; draft assets are not publicly served.
- [ ] At least one source is declared and cited where needed.
- [ ] Headings use only `h2`/`h3`; anchors are unique and stable.
- [ ] Internal links resolve to published articles and anchors.
- [ ] No imports, exports, expressions, raw HTML or unapproved components.
- [ ] Images have descriptive alternative text.
- [ ] Risk and ownership qualifications are present where relevant.
- [ ] Human editorial review is complete.
- [ ] `npm run learn:registry` and the full check suite pass.
