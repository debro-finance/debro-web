import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import type { LearnMetadata } from "@/lib/learn/schema";

export const FIXTURE_NOW = new Date("2026-12-02T00:00:00.000Z");

export function publishedMetadata(
  overrides: Partial<LearnMetadata> = {},
): LearnMetadata {
  return {
    schemaVersion: 1,
    slug: "tokenized-assets-explained",
    title: "Tokenized Assets Explained",
    description:
      "A clear introduction to tokenized assets and the questions investors should ask.",
    category: "Tokenized Assets",
    type: "Explainer",
    level: "Beginner",
    author: "DeBro Editorial",
    status: "published",
    publishedAt: "2026-11-01",
    updatedAt: null,
    coverImage: {
      src: "/learn/covers/tokenized-assets-explained.webp",
      alt: "Abstract illustration of tokenized financial assets.",
    },
    ogImage: "/learn/og/tokenized-assets-explained.png",
    relatedArticles: [],
    sources: [
      {
        id: "example-source",
        title: "Example primary source",
        publisher: "Example Publisher",
        url: "https://example.com/source",
        accessedAt: "2026-11-01",
      },
    ],
    ...overrides,
  };
}

export function draftMetadata(
  overrides: Partial<LearnMetadata> = {},
): LearnMetadata {
  return publishedMetadata({
    slug: "draft-article",
    title: "Draft Article",
    description: "",
    status: "draft",
    publishedAt: null,
    updatedAt: null,
    coverImage: null,
    ogImage: null,
    relatedArticles: [],
    sources: [],
    ...overrides,
  });
}

export type LearnFixture = {
  root: string;
  contentRoot: string;
  publicRoot: string;
  generatedRegistryPath: string;
  writeArticle: (options: {
    metadata: LearnMetadata;
    content?: string;
    createAssets?: boolean;
    createDiagramAssets?: string[];
  }) => void;
  cleanup: () => void;
};

export const DEFAULT_FIXTURE_CONTENT = `## What is a tokenized asset?

A tokenized asset is a digital representation that may provide economic exposure to an
underlying asset. The rights and restrictions depend on the issuer and structure.

### Why structure matters

A token is not automatically the same as direct legal ownership. Investors should read the
issuer's terms.

<KeyTakeaways title="Key points">
- Economic exposure and legal ownership can differ.
- Product terms vary by issuer.
</KeyTakeaways>

<EditorialNote title="Educational note">
This is educational content, not investment advice.
</EditorialNote>

| Consideration | Question to ask |
| --- | --- |
| Ownership | What rights does the token provide? |
| Transferability | Which restrictions apply? |

<Citation source="example-source" />
`;

export const DEFAULT_DRAFT_FIXTURE_CONTENT = DEFAULT_FIXTURE_CONTENT.replace(
  /\n<Citation source="example-source" \/>\n/,
  "\n",
);

export function createLearnFixture(): LearnFixture {
  const root = mkdtempSync(path.join(os.tmpdir(), "debro-learn-"));
  const contentRoot = path.join(root, "content", "learn");
  const publicRoot = path.join(root, "public");
  const generatedRegistryPath = path.join(root, "generated-registry.ts");

  mkdirSync(contentRoot, { recursive: true });
  mkdirSync(path.join(publicRoot, "learn", "covers"), { recursive: true });
  mkdirSync(path.join(publicRoot, "learn", "og"), { recursive: true });
  mkdirSync(path.join(publicRoot, "learn", "diagrams"), { recursive: true });

  return {
    root,
    contentRoot,
    publicRoot,
    generatedRegistryPath,
    writeArticle({
      metadata,
      content,
      createAssets = true,
      createDiagramAssets = [],
    }) {
      const resolvedContent =
        content ??
        (metadata.status === "draft"
          ? DEFAULT_DRAFT_FIXTURE_CONTENT
          : DEFAULT_FIXTURE_CONTENT);
      const articleDirectory = path.join(contentRoot, metadata.slug);
      mkdirSync(articleDirectory, { recursive: true });
      writeFileSync(
        path.join(articleDirectory, "metadata.json"),
        `${JSON.stringify(metadata, null, 2)}\n`,
        "utf8",
      );
      writeFileSync(path.join(articleDirectory, "article.mdx"), resolvedContent, "utf8");

      if (createAssets && metadata.coverImage) {
        const coverPath = path.join(publicRoot, `.${metadata.coverImage.src}`);
        mkdirSync(path.dirname(coverPath), { recursive: true });
        writeFileSync(coverPath, "fixture-cover", "utf8");
      }

      if (createAssets && metadata.ogImage) {
        const ogPath = path.join(publicRoot, `.${metadata.ogImage}`);
        mkdirSync(path.dirname(ogPath), { recursive: true });
        writeFileSync(ogPath, "fixture-og", "utf8");
      }

      for (const diagram of createDiagramAssets) {
        const diagramPath = path.join(publicRoot, `.${diagram}`);
        mkdirSync(path.dirname(diagramPath), { recursive: true });
        writeFileSync(diagramPath, "fixture-diagram", "utf8");
      }
    },
    cleanup() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}
