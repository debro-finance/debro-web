import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LearnArticleSummary } from "@/lib/learn/articles";
import { buildRssFeed, buildRssResponse } from "@/lib/learn/rss";
import {
  buildEditorialPolicyMetadata,
  buildLearnArticleMetadata,
  buildLearnArticleStructuredData,
  buildLearnIndexMetadata,
  buildSitemap,
} from "@/lib/seo";
import { LEARN_RELEASE_READY, isLearnEnabled } from "@/lib/site";

const article: LearnArticleSummary = {
  slug: "tokenized-assets-explained",
  title: "Tokenized assets & market structure",
  description:
    "A clear introduction to tokenized assets and the questions investors should ask.",
  category: "Tokenized Assets",
  type: "Explainer",
  level: "Beginner",
  author: "DeBro Editorial",
  publishedAt: "2026-11-01",
  updatedAt: "2026-11-15",
  coverImage: {
    src: "/learn/covers/tokenized-assets-explained.webp",
    alt: "Abstract illustration of tokenized financial assets.",
  },
  ogImage: "/learn/og/tokenized-assets-explained.png",
  relatedArticles: [],
  sources: [],
  readingTimeMinutes: 4,
};

beforeEach(() => {
  vi.stubEnv("SITE_INDEXABLE", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("LEARN_DEV_PREVIEW", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Learn release readiness", () => {
  it("follows the centralized release gate regardless of preview flags", () => {
    expect(LEARN_RELEASE_READY).toBe(true);
    expect(isLearnEnabled()).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LEARN_DEV_PREVIEW", "true");
    expect(isLearnEnabled()).toBe(true);

    vi.stubEnv("LEARN_DEV_PREVIEW", "");
    expect(isLearnEnabled()).toBe(true);
  });
});

describe("Learn sitemap integration", () => {
  it("remains empty while the site is not indexable", () => {
    expect(buildSitemap({ learnEnabled: true, learnArticles: [article] })).toEqual([]);
  });

  it("does not add Learn routes before Learn is enabled", () => {
    vi.stubEnv("SITE_INDEXABLE", "true");
    vi.stubEnv("VERCEL_ENV", "production");

    const sitemap = buildSitemap({ learnEnabled: false, learnArticles: [article] });

    expect(sitemap.map((entry) => entry.url)).toEqual(["https://debro.finance/"]);
  });

  it("adds published Learn routes without drafts or RSS when enabled", () => {
    vi.stubEnv("SITE_INDEXABLE", "true");
    vi.stubEnv("VERCEL_ENV", "production");

    const sitemap = buildSitemap({ learnEnabled: true, learnArticles: [article] });
    const urls = sitemap.map((entry) => entry.url);

    expect(urls).toEqual([
      "https://debro.finance/",
      "https://debro.finance/learn",
      "https://debro.finance/learn/editorial-policy",
      "https://debro.finance/learn/tokenized-assets-explained",
    ]);
    expect(urls).not.toContain("https://debro.finance/learn/rss.xml");
    expect(JSON.stringify(sitemap)).not.toMatch(/draft/i);
  });
});

describe("Learn metadata and structured data", () => {
  it("builds index and editorial-policy metadata with canonical routes", () => {
    const index = buildLearnIndexMetadata();
    expect(index.title).toBe("Learn");
    expect(index.alternates?.canonical).toBe("/learn");
    expect(index.alternates?.types).toEqual({
      "application/rss+xml": "/learn/rss.xml",
    });
    expect(index.robots).toMatchObject({ index: false, follow: false });

    const policy = buildEditorialPolicyMetadata();
    expect(policy.alternates?.canonical).toBe("/learn/editorial-policy");
    expect(policy.robots).toMatchObject({ index: false, follow: false });
  });

  it("uses the shared Learn social card for the index and editorial policy", () => {
    for (const metadata of [
      buildLearnIndexMetadata(),
      buildEditorialPolicyMetadata(),
    ]) {
      expect(metadata.openGraph?.images).toMatchObject([
        {
          url: "/branding/og-learn-v2.png",
          width: 1200,
          height: 630,
        },
      ]);
      expect(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        images: ["/branding/og-learn-v2.png"],
      });
    }
  });

  it("builds article metadata that overrides homepage sharing fields", () => {
    vi.stubEnv("SITE_INDEXABLE", "true");
    vi.stubEnv("VERCEL_ENV", "production");

    const metadata = buildLearnArticleMetadata(article);

    expect(metadata.title).toBe(article.title);
    expect(metadata.description).toBe(article.description);
    expect(metadata.alternates?.canonical).toBe(
      "/learn/tokenized-assets-explained",
    );
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      url: "/learn/tokenized-assets-explained",
      publishedTime: "2026-11-01T00:00:00.000Z",
      modifiedTime: "2026-11-15T00:00:00.000Z",
      section: "Tokenized Assets",
    });
    expect(metadata.openGraph?.images).toMatchObject([{ url: article.ogImage }]);
    expect(metadata.twitter).toMatchObject({
      images: [article.ogImage],
    });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
  });

  it("includes Article and BreadcrumbList structured data for published articles", () => {
    const data = buildLearnArticleStructuredData(article);
    const serialized = JSON.stringify(data);

    expect(serialized).toContain('"@type":"Article"');
    expect(serialized).toContain('"@type":"BreadcrumbList"');
    expect(serialized).toContain(
      "https://debro.finance/learn/tokenized-assets-explained",
    );
    expect(serialized).toContain("2026-11-01T00:00:00.000Z");
  });
});

describe("Learn RSS", () => {
  it("refuses to build a feed before Learn is enabled", () => {
    expect(() => buildRssFeed([article], { learnEnabled: false })).toThrow(
      /publicly enabled/,
    );
  });

  it("escapes feed values and excludes content not supplied as published", () => {
    const feed = buildRssFeed([article], {
      learnEnabled: true,
      siteUrl: "https://debro.finance",
    });

    expect(feed).toContain("<title>Tokenized assets &amp; market structure</title>");
    expect(feed).toContain(
      "<link>https://debro.finance/learn/tokenized-assets-explained</link>",
    );
    expect(feed).toContain("<pubDate>Sun, 01 Nov 2026 00:00:00 GMT</pubDate>");
    expect(feed).not.toMatch(/draft/i);
  });

  it("serves the feed only when Learn is enabled and the site is indexable", () => {
    expect(buildRssResponse([article]).status).toBe(404);

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("LEARN_DEV_PREVIEW", "true");
    expect(buildRssResponse([article]).status).toBe(404);

    vi.stubEnv("SITE_INDEXABLE", "true");
    vi.stubEnv("VERCEL_ENV", "production");
    const response = buildRssResponse([article]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "application/rss+xml; charset=utf-8",
    );
  });
});
