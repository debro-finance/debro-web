import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(process.argv[2] ?? process.cwd());
const articles = [
  {
    slug: "tokenized-assets-explained",
    title: "Preview fixture: Understanding tokenized asset structures, disclosures, and investor rights",
    description:
      "A local-only visual fixture for checking the Learn reading experience. This is sample layout content, not a published article.",
    category: "Tokenized Assets",
    type: "Explainer",
    level: "Beginner",
    publishedAt: "2026-11-20",
    updatedAt: "2026-11-28",
    coverAlt: "Local preview illustration with restrained geometric navy forms",
    cover: "#141B3D",
    neutral: "#CBD0DC",
    relatedArticles: ["investing-fundamentals-guide", "markets-comparison"],
    article: null,
  },
  {
    slug: "investing-fundamentals-guide",
    title: "Preview fixture: Reading a conceptual outline",
    description: "A local-only visual fixture for secondary article rows and related article rendering.",
    category: "Investing",
    type: "Guide",
    level: "Intermediate",
    publishedAt: "2026-11-18",
    updatedAt: null,
    coverAlt: "Local preview illustration with a small neutral form",
    cover: "#1E274F",
    neutral: "#E6E7EB",
    relatedArticles: ["tokenized-assets-explained"],
    article:
      "## Preview-only guide layout\n\nThis article is a local visual fixture. Its purpose is to show a different type and intermediate difficulty label in the listing.\n",
  },
  {
    slug: "markets-comparison",
    title: "Preview fixture: Comparing alternate page compositions",
    description: "A local-only visual fixture for secondary listing content and advanced difficulty metadata.",
    category: "Financial Markets",
    type: "Comparison",
    level: "Advanced",
    publishedAt: "2026-11-10",
    updatedAt: null,
    coverAlt: "Local preview illustration with a broad neutral shape",
    cover: "#141B3D",
    neutral: "#FAFAFA",
    relatedArticles: ["tokenized-assets-explained"],
    article:
      "## Preview-only comparison layout\n\nThis article is local-only fixture content for checking listing density and the advanced difficulty indicator.\n",
  },
];

const contentDirectory = path.join(root, "content/learn");
const coverDirectory = path.join(root, "public/learn/covers");
const ogDirectory = path.join(root, "public/learn/og");
const diagramDirectory = path.join(root, "public/learn/diagrams");
await Promise.all(
  [contentDirectory, coverDirectory, ogDirectory, diagramDirectory].map((directory) =>
    mkdir(directory, { recursive: true }),
  ),
);

for (const item of articles) {
  const articleDirectory = path.join(contentDirectory, item.slug);
  const metadata = {
    schemaVersion: 1,
    slug: item.slug,
    title: item.title,
    description: item.description,
    category: item.category,
    type: item.type,
    level: item.level,
    author: "DeBro Editorial",
    status: "published",
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
    coverImage: {
      src: `/learn/covers/${item.slug}.webp`,
      alt: item.coverAlt,
    },
    ogImage: `/learn/og/${item.slug}.png`,
    relatedArticles: item.relatedArticles,
    sources: [
      {
        id: "preview-reference",
        title: "Local visual fixture reference",
        publisher: "DeBro Learn Preview",
        url: "https://example.com/local-preview-reference",
        accessedAt: item.publishedAt,
      },
    ],
  };
  await mkdir(articleDirectory, { recursive: true });
  await Promise.all([
    writeFile(path.join(articleDirectory, "metadata.json"), `${JSON.stringify(metadata, null, 2)}\n`),
    writeFile(
      path.join(articleDirectory, "article.mdx"),
      item.article ??
        `## Preview content and layout

This local-only article fixture exists to exercise responsive reading typography, table of contents behavior, sources, and the footer. Its prose is illustrative placeholder copy and is not an educational article.

<KeyTakeaways title="Preview fixture">
- This content exists only to validate layout and component rendering.
- It is not a published DeBro Learn article.
- Remove the isolated preview worktree when visual QA is complete.
</KeyTakeaways>

### Supporting section

This paragraph provides realistic line lengths for visual inspection. It does not describe a financial product, issuer, investment opportunity, or legal right.

<EditorialNote title="Preview-only note">
The following illustrative structure is fixture content and must never be treated as editorial guidance.
</EditorialNote>

| Fixture element | Purpose |
| --- | --- |
| Long title | Check wrapping |
| Technical figure | Check intrinsic dimensions |
| Table | Check narrow-screen overflow |

<Figure src="/learn/diagrams/technical-diagram.svg" alt="Preview diagram of three neutral labeled boxes connected in sequence" width="720" height="420" caption="Local preview diagram; not a product or financial representation." />

![Preview-only abstract illustration](/learn/diagrams/technical-diagram.svg)

<Citation source="preview-reference" />

${Array.from(
  { length: 15 },
  (_, index) => `## Reading section ${index + 1}

This sample passage extends the page to make it possible to observe the sticky contents navigation at multiple scroll positions. It contains no financial information or advice.

### Nested section ${index + 1}

This subsection is included to verify indentation and heading hierarchy in the table of contents.
`,
).join("\n")}
`,
      "utf8",
    ),
    (async () => {
      const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#F0F0F2"/><rect x="150" y="80" width="600" height="440" rx="28" fill="${item.cover}"/><circle cx="450" cy="300" r="150" fill="${item.neutral}"/><rect x="405" y="180" width="90" height="240" rx="45" fill="${item.cover}"/></svg>`;
      const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F0F0F2"/><rect x="760" y="80" width="340" height="470" rx="24" fill="${item.cover}"/><circle cx="930" cy="315" r="120" fill="${item.neutral}"/><rect x="890" y="215" width="80" height="200" rx="40" fill="${item.cover}"/></svg>`;
      await Promise.all([
        sharp(Buffer.from(cover))
          .webp({ quality: 86 })
          .toFile(path.join(coverDirectory, `${item.slug}.webp`)),
        sharp(Buffer.from(og))
          .png()
          .toFile(path.join(ogDirectory, `${item.slug}.png`)),
      ]);
    })(),
  ]);
}

await writeFile(
  path.join(diagramDirectory, "technical-diagram.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" role="img" aria-labelledby="title description"><title id="title">Preview diagram</title><desc id="description">Three neutral labeled boxes connected in sequence.</desc><rect width="720" height="420" rx="20" fill="#F0F0F2"/><g fill="#FAFAFA" stroke="#DDDFE4" stroke-width="2"><rect x="55" y="80" width="180" height="260" rx="12"/><rect x="270" y="80" width="180" height="260" rx="12"/><rect x="485" y="80" width="180" height="260" rx="12"/></g><g fill="#141B3D" font-family="Arial,sans-serif" font-size="20" text-anchor="middle" font-weight="700"><text x="145" y="205">One</text><text x="360" y="205">Two</text><text x="575" y="205">Three</text></g><path d="M235 210h35m180 0h35" stroke="#767981" stroke-width="3"/></svg>\n`,
  "utf8",
);

console.log(`Created isolated Learn preview content and assets in ${root}.`);
