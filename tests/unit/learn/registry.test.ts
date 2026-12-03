import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  LearnContentValidationError,
  type LearnIssue,
} from "@/lib/learn/schema";
import { createLearnRegistry } from "@/lib/learn/articles";
import {
  DEFAULT_FIXTURE_CONTENT,
  FIXTURE_NOW,
  createLearnFixture,
  draftMetadata,
  publishedMetadata,
  type LearnFixture,
} from "./helpers";

let fixture: LearnFixture;

beforeEach(() => {
  fixture = createLearnFixture();
});

afterEach(() => {
  fixture.cleanup();
});

function registry() {
  return createLearnRegistry({
    contentRoot: fixture.contentRoot,
    publicRoot: fixture.publicRoot,
    generatedRegistryPath: fixture.generatedRegistryPath,
    checkGeneratedRegistry: false,
    now: FIXTURE_NOW,
  });
}

function captureIssues(): LearnIssue[] {
  try {
    registry();
  } catch (error) {
    if (error instanceof LearnContentValidationError) {
      return error.issues;
    }
    throw error;
  }
  throw new Error("Expected Learn content validation to fail.");
}

function published(slug: string, publishedAt: string, overrides = {}) {
  return publishedMetadata({
    slug,
    title: `Article ${slug}`,
    publishedAt,
    coverImage: {
      src: `/learn/covers/${slug}.webp`,
      alt: `Cover illustration for ${slug}.`,
    },
    ogImage: `/learn/og/${slug}.png`,
    ...overrides,
  });
}

describe("Learn article registry", () => {
  it("handles an empty collection gracefully", () => {
    const result = registry();

    expect(result.getPublishedArticles()).toEqual([]);
    expect(result.getLatestPublishedArticle()).toBeNull();
    expect(result.getPublishedArticlesForListing()).toEqual([]);
    expect(result.getPublishedArticleBySlug("unknown")).toBeNull();
    expect(result.getRelatedArticles("unknown")).toEqual([]);
  });

  it("excludes drafts from every public lookup", () => {
    fixture.writeArticle({ metadata: published("published-article", "2026-11-01") });
    fixture.writeArticle({ metadata: draftMetadata() });

    const result = registry();

    expect(result.getPublishedArticles().map((article) => article.slug)).toEqual([
      "published-article",
    ]);
    expect(result.getPublishedArticleBySlug("draft-article")).toBeNull();
    expect(result.getRelatedArticles("draft-article")).toEqual([]);
  });

  it("sorts published articles by date descending and slug ascending", () => {
    fixture.writeArticle({ metadata: published("beta-article", "2026-11-02") });
    fixture.writeArticle({ metadata: published("alpha-article", "2026-11-02") });
    fixture.writeArticle({ metadata: published("gamma-article", "2026-11-01") });

    const result = registry();

    expect(result.getPublishedArticles().map((article) => article.slug)).toEqual([
      "alpha-article",
      "beta-article",
      "gamma-article",
    ]);
    expect(result.getLatestPublishedArticle()?.slug).toBe("alpha-article");
    expect(result.getPublishedArticlesForListing().map((article) => article.slug)).toEqual([
      "beta-article",
      "gamma-article",
    ]);
  });

  it("uses the initial collection reading order for same-date launch articles", () => {
    fixture.writeArticle({
      metadata: published("do-tokenized-stocks-pay-dividends", "2026-12-01"),
    });
    fixture.writeArticle({
      metadata: published("what-are-tokenized-stocks", "2026-12-01"),
    });
    fixture.writeArticle({
      metadata: published("tokenized-stocks-vs-traditional-stocks", "2026-12-01"),
    });

    const result = registry();

    expect(result.getPublishedArticles().map((article) => article.slug)).toEqual([
      "what-are-tokenized-stocks",
      "tokenized-stocks-vs-traditional-stocks",
      "do-tokenized-stocks-pay-dividends",
    ]);
    expect(result.getLatestPublishedArticle()?.slug).toBe("what-are-tokenized-stocks");
    expect(result.getPublishedArticlesForListing().map((article) => article.slug)).toEqual([
      "tokenized-stocks-vs-traditional-stocks",
      "do-tokenized-stocks-pay-dividends",
    ]);
  });

  it("orders initial and unrelated same-date articles with a consistent total order", () => {
    const sameDate = "2026-12-01";
    const collection = [
      "do-tokenized-stocks-pay-dividends",
      "what-are-tokenized-stocks",
      "zzz-unrelated",
      "tokenized-stocks-vs-traditional-stocks",
      "mmm-unrelated",
      "aaa-unrelated",
    ];
    const expected = [
      "what-are-tokenized-stocks",
      "tokenized-stocks-vs-traditional-stocks",
      "do-tokenized-stocks-pay-dividends",
      "aaa-unrelated",
      "mmm-unrelated",
      "zzz-unrelated",
    ];

    for (const slug of collection) {
      fixture.writeArticle({ metadata: published(slug, sameDate) });
    }
    const forward = registry().getPublishedArticles().map((article) => article.slug);

    // Rewrite the same set in the opposite order; directory discovery is
    // sorted, so the registry must produce the identical total ordering.
    for (const slug of [...collection].reverse()) {
      fixture.writeArticle({ metadata: published(slug, sameDate) });
    }
    const reversed = registry().getPublishedArticles().map((article) => article.slug);

    expect(forward).toEqual(expected);
    expect(reversed).toEqual(expected);
    expect(registry().getLatestPublishedArticle()?.slug).toBe(
      "what-are-tokenized-stocks",
    );
  });

  it("still features a genuinely newer article over the initial collection", () => {
    fixture.writeArticle({
      metadata: published("what-are-tokenized-stocks", "2026-12-01"),
    });
    fixture.writeArticle({
      metadata: published("tokenized-stocks-vs-traditional-stocks", "2026-12-01"),
    });
    fixture.writeArticle({
      metadata: published("do-tokenized-stocks-pay-dividends", "2026-12-01"),
    });
    fixture.writeArticle({ metadata: published("newer-article", "2026-12-02") });

    const result = registry();

    expect(result.getLatestPublishedArticle()?.slug).toBe("newer-article");
    expect(result.getPublishedArticles().map((article) => article.slug)).toEqual([
      "newer-article",
      "what-are-tokenized-stocks",
      "tokenized-stocks-vs-traditional-stocks",
      "do-tokenized-stocks-pay-dividends",
    ]);
  });

  it("does not reorder an existing article when only its update date changes", () => {
    fixture.writeArticle({
      metadata: published("older-article", "2026-10-01", {
        updatedAt: "2026-12-01",
      }),
    });
    fixture.writeArticle({
      metadata: published("newer-article", "2026-11-01", {
        updatedAt: "2026-11-02",
      }),
    });

    const result = registry();

    expect(result.getPublishedArticles().map((article) => article.slug)).toEqual([
      "newer-article",
      "older-article",
    ]);
  });

  it("resolves related articles only from the published set", () => {
    fixture.writeArticle({
      metadata: published("first-article", "2026-11-02", {
        relatedArticles: ["second-article"],
      }),
    });
    fixture.writeArticle({ metadata: published("second-article", "2026-11-01") });

    const result = registry();

    expect(result.getRelatedArticles("first-article").map((article) => article.slug)).toEqual([
      "second-article",
    ]);
    expect(result.getRelatedArticles("second-article")).toEqual([]);
  });

  it("resolves valid related articles and internal article links", () => {
    fixture.writeArticle({
      metadata: published("first-article", "2026-11-02", {
        relatedArticles: ["second-article"],
      }),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[Second section](/learn/second-article#what-is-a-tokenized-asset)\n\n[Local heading](#what-is-a-tokenized-asset)\n`,
    });
    fixture.writeArticle({
      metadata: published("second-article", "2026-11-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[First heading](/learn/first-article#why-structure-matters)\n`,
    });

    const result = registry();

    expect(result.getRelatedArticles("first-article").map((item) => item.slug)).toEqual([
      "second-article",
    ]);
  });

  it("rejects internal links to unknown target anchors", () => {
    fixture.writeArticle({ metadata: published("first-article", "2026-11-02") });
    fixture.writeArticle({
      metadata: published("second-article", "2026-11-01"),
    });
    fixture.writeArticle({
      metadata: published("third-article", "2026-10-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[Missing anchor](/learn/second-article#not-a-heading)\n`,
    });

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "link",
          message: expect.stringContaining("unknown anchor"),
        }),
      ]),
    );
  });

  it("handles malformed internal anchors without crashing", () => {
    fixture.writeArticle({
      metadata: published("broken-anchor", "2026-11-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[Broken anchor](#%)\n`,
    });

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "href",
          message: expect.stringContaining("malformed percent encoding"),
        }),
      ]),
    );
  });

  it("rejects related articles that are not published", () => {
    fixture.writeArticle({
      metadata: published("first-article", "2026-11-02", {
        relatedArticles: ["draft-article"],
      }),
    });
    fixture.writeArticle({ metadata: draftMetadata() });

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          article: "first-article",
          field: "relatedArticles.0",
          message: expect.stringContaining("not published"),
        }),
      ]),
    );
  });

  it("rejects directory and metadata slug mismatches", () => {
    const metadata = published("real-slug", "2026-11-01");
    fixture.writeArticle({ metadata });
    const wrongDirectory = `${fixture.contentRoot}/wrong-directory`;
    mkdirSync(wrongDirectory, { recursive: true });
    writeFileSync(
      `${wrongDirectory}/metadata.json`,
      JSON.stringify({ ...metadata, slug: "different-slug" }),
      "utf8",
    );
    writeFileSync(`${wrongDirectory}/article.mdx`, DEFAULT_FIXTURE_CONTENT, "utf8");

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "slug",
          message: expect.stringContaining("does not match"),
        }),
      ]),
    );
  });

  it("rejects duplicate article slugs across directories", () => {
    const metadata = published("same-slug", "2026-11-01");
    fixture.writeArticle({ metadata });
    const duplicateDirectory = `${fixture.contentRoot}/duplicate-directory`;
    mkdirSync(duplicateDirectory, { recursive: true });
    writeFileSync(
      `${duplicateDirectory}/metadata.json`,
      JSON.stringify({ ...metadata, title: "Duplicate title" }),
      "utf8",
    );
    writeFileSync(`${duplicateDirectory}/article.mdx`, DEFAULT_FIXTURE_CONTENT, "utf8");

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "slug",
          message: expect.stringContaining("Duplicate article slug"),
        }),
      ]),
    );
  });

  it("rejects future publication and update dates", () => {
    fixture.writeArticle({
      metadata: published("future-article", "2026-12-03"),
    });
    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "publishedAt",
          message: expect.stringContaining("future"),
        }),
      ]),
    );

    fixture.cleanup();
    fixture = createLearnFixture();
    fixture.writeArticle({
      metadata: published("future-update", "2026-11-01", {
        updatedAt: "2026-12-03",
      }),
    });
    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "updatedAt",
          message: expect.stringContaining("future"),
        }),
      ]),
    );
  });

  it("rejects missing published cover and Open Graph assets", () => {
    fixture.writeArticle({
      metadata: published("missing-assets", "2026-11-01"),
      createAssets: false,
    });

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "coverImage.src" }),
        expect.objectContaining({ field: "ogImage" }),
      ]),
    );
  });

  it("rejects draft assets that are publicly served", () => {
    fixture.writeArticle({
      metadata: draftMetadata({
        coverImage: {
          src: "/learn/covers/draft-article.webp",
          alt: "A draft cover.",
        },
        ogImage: "/learn/og/draft-article.png",
      }),
      createAssets: true,
    });

    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "coverImage.src",
          message: expect.stringContaining("must not be publicly served"),
        }),
      ]),
    );
  });

  it("rejects unresolved citation sources and internal links", () => {
    fixture.writeArticle({
      metadata: published("broken-links", "2026-11-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n<Citation source="missing-source" />\n\n[Missing](/learn/not-published)\n\n[Missing anchor](#not-a-heading)\n`,
    });

    const issues = captureIssues();
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "Citation.source",
          message: expect.stringContaining("undeclared source"),
        }),
        expect.objectContaining({
          field: "link",
          message: expect.stringContaining("unpublished or unknown"),
        }),
        expect.objectContaining({
          field: "link",
          message: expect.stringContaining("does not resolve"),
        }),
      ]),
    );
  });

  it("rejects a stale generated registry and leaked drafts", () => {
    fixture.writeArticle({ metadata: published("published-article", "2026-11-01") });
    fixture.writeArticle({ metadata: draftMetadata() });
    writeFileSync(
      fixture.generatedRegistryPath,
      'import("./content/learn/draft-article/article.mdx");\n',
      "utf8",
    );

    let issues: LearnIssue[] = [];
    try {
      createLearnRegistry({
        contentRoot: fixture.contentRoot,
        publicRoot: fixture.publicRoot,
        generatedRegistryPath: fixture.generatedRegistryPath,
        checkGeneratedRegistry: true,
        now: FIXTURE_NOW,
      });
    } catch (error) {
      if (error instanceof LearnContentValidationError) {
        issues = error.issues;
      } else {
        throw error;
      }
    }

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "registry",
          message: expect.stringContaining("missing published article"),
        }),
        expect.objectContaining({
          field: "registry",
          message: expect.stringContaining("unpublished or unknown"),
        }),
      ]),
    );
  });

  it("rejects unsupported routes and accepts known institutional routes", () => {
    fixture.writeArticle({
      metadata: published("link-policy", "2026-11-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[Policy](/learn/editorial-policy)\n[FAQ](/#faq)\n[Privacy](/waitlist-privacy)\n`,
    });
    expect(registry().getPublishedArticleBySlug("link-policy")).not.toBeNull();

    fixture.cleanup();
    fixture = createLearnFixture();
    fixture.writeArticle({
      metadata: published("unsupported-route", "2026-11-01"),
      content: `${DEFAULT_FIXTURE_CONTENT}\n\n[Unsupported](/products)\n[Extra Learn path](/learn/editorial-policy/extra)\n`,
    });
    expect(captureIssues()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "link",
          message: expect.stringContaining("unsupported institutional route"),
        }),
        expect.objectContaining({
          field: "link",
          message: expect.stringContaining("does not match a supported route"),
        }),
      ]),
    );
  });

  it("rejects symlinks and unreferenced public Learn assets", () => {
    fixture.writeArticle({
      metadata: published("asset-policy", "2026-11-01"),
      content: DEFAULT_FIXTURE_CONTENT,
    });

    const outside = `${fixture.root}/outside.txt`;
    writeFileSync(outside, "outside", "utf8");
    symlinkSync(outside, `${fixture.publicRoot}/learn/diagrams/leaked.webp`);

    const issues = captureIssues();
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: expect.stringContaining("symbolic links"),
        }),
      ]),
    );
  });

  it("rejects extra, malformed, and draft registry content exactly", () => {
    fixture.writeArticle({ metadata: published("published-article", "2026-11-01") });
    fixture.writeArticle({ metadata: draftMetadata() });
    writeFileSync(
      fixture.generatedRegistryPath,
      "export const unexpected = true;\n",
      "utf8",
    );

    let issues: LearnIssue[] = [];
    try {
      createLearnRegistry({
        contentRoot: fixture.contentRoot,
        publicRoot: fixture.publicRoot,
        generatedRegistryPath: fixture.generatedRegistryPath,
        checkGeneratedRegistry: true,
        now: FIXTURE_NOW,
      });
    } catch (error) {
      if (error instanceof LearnContentValidationError) {
        issues = error.issues;
      } else {
        throw error;
      }
    }
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "registry",
          message: expect.stringContaining("does not exactly match"),
        }),
      ]),
    );
  });
});
