import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { validateLearnMdx, type MdxValidationOptions } from "@/lib/learn/mdx";
import {
  createLearnFixture,
  publishedMetadata,
  type LearnFixture,
} from "./helpers";

let fixture: LearnFixture;
let options: MdxValidationOptions;

beforeEach(() => {
  fixture = createLearnFixture();
  const metadata = publishedMetadata();
  fixture.writeArticle({
    metadata,
    createDiagramAssets: ["/learn/diagrams/example.webp"],
  });
  options = {
    articleSlug: metadata.slug,
    file: "content/learn/tokenized-assets-explained/article.mdx",
    published: true,
    sources: metadata.sources,
    publicRoot: fixture.publicRoot,
  };
});

afterEach(() => {
  fixture.cleanup();
  vi.unstubAllEnvs();
});

function messages(content: string, overrides: Partial<MdxValidationOptions> = {}) {
  return validateLearnMdx(content, { ...options, ...overrides }).issues.map(
    (issue) => issue.message,
  );
}

describe("Learn MDX validation", () => {
  it("accepts the approved editorial subset", () => {
    const result = validateLearnMdx(
      `## What is a tokenized asset?

A tokenized asset may provide economic exposure to an underlying asset. Read the
[issuer terms](https://example.com/terms) and our [editorial policy](/learn/editorial-policy).

### Why structure matters

<KeyTakeaways title="Key points">
- Economic exposure and legal ownership can differ.
</KeyTakeaways>

<EditorialNote title="Educational note">
This is educational content, not investment advice.
</EditorialNote>

| Consideration | Question |
| --- | --- |
| Ownership | What rights apply? |

![A diagram of token structure](/learn/diagrams/example.webp)

<Figure src="/learn/diagrams/example.webp" alt="A diagram of token structure" width="1200" height="800" caption="Token structure" />

<Citation source="example-source" />

[Back to top](#what-is-a-tokenized-asset)
`,
      options,
    );

    expect(result.issues).toEqual([]);
    expect(result.tableOfContents).toEqual([
      { id: "what-is-a-tokenized-asset", title: "What is a tokenized asset?", level: 2 },
      { id: "why-structure-matters", title: "Why structure matters", level: 3 },
    ]);
    expect(result.readingTimeMinutes).toBeGreaterThanOrEqual(1);
    expect(result.citationSourceIds).toEqual(["example-source"]);
  });

  it("rejects imports, exports, expressions, and raw HTML", () => {
    expect(messages(`import X from "./x"\n\ntext`)).toEqual(
      expect.arrayContaining([expect.stringContaining("Imports and exports")]),
    );
    expect(messages(`export const value = 1\n\ntext`)).toEqual(
      expect.arrayContaining([expect.stringContaining("Imports and exports")]),
    );
    expect(messages(`## Heading\n\n{1 + 1}`)).toEqual(
      expect.arrayContaining([expect.stringContaining("JavaScript expressions")]),
    );
    expect(messages(`## Heading\n\n<!-- raw html -->`)).toEqual(
      expect.arrayContaining([expect.stringContaining("could not be parsed")]),
    );
  });

  it("rejects arbitrary components, event handlers, spreads, and dynamic props", () => {
    expect(messages(`## Heading\n\n<Component />`)).toEqual(
      expect.arrayContaining([expect.stringContaining("allowlist")]),
    );
    expect(messages(`## Heading\n\n<script>alert(1)</script>`)).toEqual(
      expect.arrayContaining([expect.stringContaining("allowlist")]),
    );
    expect(messages(`## Heading\n\n<iframe src="https://example.com" />`)).toEqual(
      expect.arrayContaining([expect.stringContaining("allowlist")]),
    );
    expect(
      messages(`## Heading\n\n<KeyTakeaways onClick="alert(1)">Text</KeyTakeaways>`),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("Event handler property")]),
    );
    expect(messages(`## Heading\n\n<KeyTakeaways {...props}>Text</KeyTakeaways>`)).toEqual(
      expect.arrayContaining([expect.stringContaining("Spread or expression")]),
    );
    expect(messages(`## Heading\n\n<KeyTakeaways title={title}>Text</KeyTakeaways>`)).toEqual(
      expect.arrayContaining([expect.stringContaining("must be a static string")]),
    );
    expect(messages(`## Heading\n\n<KeyTakeaways className="custom">Text</KeyTakeaways>`)).toEqual(
      expect.arrayContaining([expect.stringContaining("is not allowed")]),
    );
  });

  it("rejects unsafe link destinations", () => {
    for (const link of [
      "[bad](javascript:alert(1))",
      "[protocol relative](//evil.example/path)",
      "[relative](relative/path)",
      "[empty]()",
      "[data](data:text/html,<script>alert(1)</script>)",
    ]) {
      expect(messages(`## Heading\n\n${link}`)).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/Unsafe URL scheme|Protocol-relative|root-relative|include a destination|Invalid link URL/),
        ]),
      );
    }
  });

  it("rejects unsafe images and missing published assets", () => {
    expect(messages(`## Heading\n\n![](/learn/diagrams/example.webp)`)).toEqual(
      expect.arrayContaining([expect.stringContaining("alternative text")]),
    );
    expect(
      messages(`## Heading\n\n![Alt](/learn/covers/../secret.webp)`),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("local files")]),
    );
    expect(
      messages(`## Heading\n\n![Alt](https://example.com/image.png)`),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("local files")]),
    );
    expect(
      messages(`## Heading\n\n![Alt](/learn/diagrams/missing.webp)`),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("does not exist")]),
    );
  });

  it("rejects draft images that are publicly served", () => {
    expect(
      messages(`## Heading\n\n![Alt](/learn/diagrams/example.webp)`, {
        published: false,
      }),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("Draft article images")]),
    );
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Alt" width="1200" height="800" />`,
        { published: false },
      ),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("Draft article images")]),
    );
  });

  it("validates citations and figures against the editorial contract", () => {
    expect(messages(`## Heading\n\n<Citation source="missing" />`)).toEqual(
      expect.arrayContaining([expect.stringContaining("undeclared source")]),
    );
    expect(messages(`## Heading\n\n<Citation />`)).toEqual(
      expect.arrayContaining([expect.stringContaining("requires a static source")]),
    );
    expect(messages(`## Heading\n\n<Citation source="example-source">text</Citation>`)).toEqual(
      expect.arrayContaining([expect.stringContaining("must be self-closing")]),
    );
    expect(messages(`## Heading\n\n<Figure />`)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("requires a static src"),
        expect.stringContaining("requires a static alt"),
      ]),
    );
    expect(
      messages(`## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Alt">text</Figure>`),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("must be self-closing")]),
    );
  });

  it("rejects YAML frontmatter and reports parse failures", () => {
    expect(messages(`---\ntitle: Frontmatter\n---\n\n## Heading\n\nText.`)).toEqual(
      expect.arrayContaining([expect.stringContaining("frontmatter")]),
    );
    expect(messages(`## Heading\n\n<KeyTakeaways`)).toEqual(
      expect.arrayContaining([expect.stringContaining("could not be parsed")]),
    );
  });

  it("rejects headings that collide with generated page anchors", () => {
    expect(messages(`## Article sources`)).toEqual(
      expect.arrayContaining([expect.stringContaining("collides with")]),
    );
    expect(messages(`## Source example source`)).toEqual(
      expect.arrayContaining([expect.stringContaining("collides with")]),
    );
  });

  it("requires readable content for published articles", () => {
    expect(messages(`\`\`\`ts\nconst hidden = true;\n\`\`\``)).toEqual(
      expect.arrayContaining([expect.stringContaining("readable editorial content")]),
    );
  });

  it("rejects reference-style links and images", () => {
    expect(
      messages(`## Heading\n\n![Diagram][diagram]\n\n[diagram]: /learn/diagrams/example.webp`),
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Reference-style images"),
        expect.stringContaining("Reference definitions"),
      ]),
    );
    expect(
      messages(`## Heading\n\n[Editorial policy][policy]\n\n[policy]: /learn/editorial-policy`),
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Reference-style links"),
        expect.stringContaining("Reference definitions"),
      ]),
    );
  });

  it("rejects duplicate and whitespace-only Figure properties", () => {
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" src="/learn/diagrams/example.webp" alt="Example diagram" width="1200" height="800" />`,
      ),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining("Duplicate JSX property")]),
    );
    expect(
      messages(`## Heading\n\n<Figure src="   " alt="   " />`),
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("requires a static src"),
        expect.stringContaining("requires a static alt"),
      ]),
    );
  });

  it("requires safe positive intrinsic dimensions for Figures", () => {
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Example diagram" width="0" height="800" />`,
      ),
    ).toEqual(expect.arrayContaining([expect.stringContaining("positive integer width")]));
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Example diagram" width="12000" height="800" />`,
      ),
    ).toEqual(expect.arrayContaining([expect.stringContaining("positive integer width")]));
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Example diagram" width="720" height="0" />`,
      ),
    ).toEqual(expect.arrayContaining([expect.stringContaining("positive integer height")]));
    expect(
      messages(
        `## Heading\n\n<Figure src="/learn/diagrams/example.webp" alt="Example diagram" width={720} height="420" />`,
      ),
    ).toEqual(expect.arrayContaining([expect.stringContaining("static string")]));
  });

  it("accepts canonical absolute links and rejects ambiguous or malformed links", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://learn.debro.finance");
    expect(
      messages(
        `## Heading\n\n[Policy](https://learn.debro.finance/learn/editorial-policy)\n[FAQ](https://learn.debro.finance/#faq)\n[Waitlist](/waitlist-privacy)`,
      ),
    ).toEqual([]);
    for (const link of [
      "[bad](//evil.example/path)",
      "[bad](/\\\\evil.example\\\\image)",
      "[bad](/%2e%2e/secret)",
    ]) {
      expect(messages(`## Heading\n\n${link}`)).not.toEqual([]);
    }
    vi.unstubAllEnvs();
  });
});
