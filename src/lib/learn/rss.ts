import {
  LEARN_DESCRIPTION,
  LEARN_PATH,
  SITE_NAME,
  getSiteUrl,
  isLearnEnabled,
  isIndexable,
} from "@/lib/site";
import type { LearnArticleSummary } from "@/lib/learn/articles";

export type RssBuildOptions = {
  siteUrl?: string;
  learnEnabled?: boolean;
};

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function rssDate(value: string): string {
  return new Date(`${value}T00:00:00.000Z`).toUTCString();
}

function sortArticles(articles: LearnArticleSummary[]): LearnArticleSummary[] {
  return [...articles].sort((left, right) => {
    if (left.publishedAt !== right.publishedAt) {
      return left.publishedAt < right.publishedAt ? 1 : -1;
    }
    if (left.slug !== right.slug) {
      return left.slug < right.slug ? -1 : 1;
    }
    return 0;
  });
}

export function buildRssFeed(
  articles: LearnArticleSummary[],
  options: RssBuildOptions = {},
): string {
  if (!(options.learnEnabled ?? isLearnEnabled())) {
    throw new Error("Learn RSS cannot be generated before the section is publicly enabled.");
  }

  const siteUrl = options.siteUrl ?? getSiteUrl();
  const learnUrl = `${siteUrl}${LEARN_PATH}`;
  const sorted = sortArticles(articles);
  const latest = sorted[0];
  const items = sorted
    .map((article) => {
      const url = `${learnUrl}/${article.slug}`;
      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <description>${escapeXml(article.description)}</description>`,
        `      <pubDate>${rssDate(article.publishedAt)}</pubDate>`,
        `      <category>${escapeXml(article.category)}</category>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${escapeXml(`${SITE_NAME} Learn`)}</title>`,
    `    <link>${escapeXml(learnUrl)}</link>`,
    `    <description>${escapeXml(LEARN_DESCRIPTION)}</description>`,
    `    <language>en-us</language>`,
    ...(latest
      ? [`    <lastBuildDate>${rssDate(latest.updatedAt ?? latest.publishedAt)}</lastBuildDate>`]
      : []),
    ...(items ? [items] : []),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export function buildRssResponse(articles: LearnArticleSummary[]): Response {
  if (!isLearnEnabled() || !isIndexable()) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  return new Response(buildRssFeed(articles, { learnEnabled: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
