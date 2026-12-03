import { describe, expect, it } from "vitest";

import {
  LEARN_AUTHOR,
  LEARN_CATEGORIES,
  LEARN_LEVELS,
  LEARN_TYPES,
  learnMetadataSchema,
} from "@/lib/learn/schema";
import { draftMetadata, publishedMetadata } from "./helpers";

function issuePaths(input: unknown): string[] {
  const result = learnMetadataSchema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

describe("Learn metadata schema", () => {
  it("accepts complete published metadata", () => {
    const result = learnMetadataSchema.safeParse(publishedMetadata());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.author).toBe(LEARN_AUTHOR);
      expect(result.data.category).toBe(LEARN_CATEGORIES[0]);
      expect(result.data.type).toBe(LEARN_TYPES[0]);
      expect(result.data.level).toBe(LEARN_LEVELS[0]);
    }
  });

  it("accepts an incomplete draft that still has a valid identity", () => {
    const result = learnMetadataSchema.safeParse(draftMetadata());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("draft");
      expect(result.data.coverImage).toBeNull();
      expect(result.data.sources).toEqual([]);
    }
  });

  it("rejects unsupported enum values and authors", () => {
    const metadata = publishedMetadata();
    expect(
      issuePaths({
        ...metadata,
        category: "Crypto",
      }),
    ).toContain("category");
    expect(
      issuePaths({
        ...metadata,
        type: "News",
      }),
    ).toContain("type");
    expect(
      issuePaths({
        ...metadata,
        level: "Expert",
      }),
    ).toContain("level");
    expect(
      issuePaths({
        ...metadata,
        author: "Someone Else",
      }),
    ).toContain("author");
  });

  it("rejects unsupported schema versions and unknown fields", () => {
    const metadata = publishedMetadata();
    expect(
      issuePaths({
        ...metadata,
        schemaVersion: 2,
      }),
    ).toContain("schemaVersion");
    expect(
      issuePaths({
        ...metadata,
        featured: true,
      }),
    ).toContain("");
  });

  it("rejects invalid, reserved, and unsafe slugs", () => {
    const metadata = publishedMetadata();
    for (const slug of ["Not-Kebab", "two words", "ab", "editorial-policy", "rss.xml"]) {
      expect(issuePaths({ ...metadata, slug })).toContain("slug");
    }
  });

  it("rejects a published article without required publication fields", () => {
    const metadata = publishedMetadata();
    expect(issuePaths({ ...metadata, publishedAt: null })).toContain("publishedAt");
    expect(issuePaths({ ...metadata, description: "" })).toContain("description");
    expect(issuePaths({ ...metadata, coverImage: null })).toContain("coverImage");
    expect(issuePaths({ ...metadata, ogImage: null })).toContain("ogImage");
    expect(issuePaths({ ...metadata, sources: [] })).toContain("sources");
  });

  it("rejects invalid update dates and unsafe asset paths", () => {
    const metadata = publishedMetadata();
    expect(
      issuePaths({
        ...metadata,
        updatedAt: "2026-10-01",
      }),
    ).toContain("updatedAt");
    expect(
      issuePaths({
        ...metadata,
        coverImage: {
          src: "/learn/covers/../secret.webp",
          alt: "A descriptive cover alternative.",
        },
      }),
    ).toContain("coverImage.src");
    expect(
      issuePaths({
        ...metadata,
        ogImage: "https://example.com/og.png",
      }),
    ).toContain("ogImage");
  });

  it("rejects self-referencing, duplicate, and duplicate-source metadata", () => {
    const metadata = publishedMetadata();
    expect(
      issuePaths({
        ...metadata,
        relatedArticles: [metadata.slug],
      }),
    ).toContain("relatedArticles.0");
    expect(
      issuePaths({
        ...metadata,
        relatedArticles: ["other-article", "other-article"],
      }),
    ).toContain("relatedArticles.1");
    expect(
      issuePaths({
        ...metadata,
        sources: [metadata.sources[0], metadata.sources[0]],
      }),
    ).toContain("sources.1.id");
  });

  it("rejects source URLs that are not HTTP or HTTPS", () => {
    const metadata = publishedMetadata();
    expect(
      issuePaths({
        ...metadata,
        sources: [
          {
            ...metadata.sources[0],
            url: "javascript:alert(1)",
          },
        ],
      }),
    ).toContain("sources.0.url");
  });
});
