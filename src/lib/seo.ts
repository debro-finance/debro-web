import type { Metadata } from "next";
import {
  SITE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
  SITE_TITLE,
  LEARN_DESCRIPTION,
  LEARN_EDITORIAL_POLICY_PATH,
  LEARN_PATH,
  LEARN_RSS_PATH,
  LEARN_TITLE,
  getSiteUrl,
  isIndexable,
  isLearnEnabled,
} from "@/lib/site";
import type { LearnArticleSummary } from "@/lib/learn/articles";
import { getPublishedArticles } from "@/lib/learn/articles";

export function buildMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const indexable = isIndexable();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: SITE_TITLE,
      template: `%s · ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    category: "finance",
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      url: "/",
      siteName: SITE_NAME,
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      locale: "en_US",
      images: [
        {
          url: "/branding/og-home-v2.png",
          width: 1200,
          height: 630,
          alt: "DeBro — a simpler way to invest in tokenized assets, with global opportunities on one platform.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: ["/branding/og-home-v2.png"],
    },
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable,
        "max-image-preview": "large",
      },
    },
  };
}

export function buildStructuredData() {
  const siteUrl = getSiteUrl();
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: SITE_NAME,
        url: siteUrl,
        logo: `${siteUrl}/branding/debro-icon-navy.svg`,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: SITE_NAME,
        inLanguage: SITE_LOCALE,
        description: SITE_DESCRIPTION,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export function buildRobots(): {
  rules: { userAgent: string; allow?: string; disallow?: string };
  sitemap?: string;
  host?: string;
} {
  if (!isIndexable()) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
    host: getSiteUrl(),
  };
}

export type SitemapOptions = {
  learnEnabled?: boolean;
  learnArticles?: LearnArticleSummary[];
};

export function buildSitemap(options: SitemapOptions = {}): MetadataRouteEntry[] {
  if (!isIndexable()) {
    return [];
  }

  const siteUrl = getSiteUrl();
  const entries: MetadataRouteEntry[] = [
    {
      url: `${siteUrl}/`,
      lastModified: new Date("2026-11-18T00:00:00.000Z"),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];

  const learnEnabled = options.learnEnabled ?? isLearnEnabled();
  if (!learnEnabled) {
    return entries;
  }

  const articles = options.learnArticles ?? getPublishedArticles();
  const latestArticle = articles[0];

  entries.push({
    url: `${siteUrl}/learn`,
    ...(latestArticle
      ? { lastModified: new Date(`${latestArticle.updatedAt ?? latestArticle.publishedAt}T00:00:00.000Z`) }
      : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  });
  entries.push({
    url: `${siteUrl}/learn/editorial-policy`,
    changeFrequency: "monthly",
    priority: 0.4,
  });

  for (const article of articles) {
    entries.push({
      url: `${siteUrl}/learn/${article.slug}`,
      lastModified: new Date(`${article.updatedAt ?? article.publishedAt}T00:00:00.000Z`),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return entries;
}

export type MetadataRouteEntry = {
  url: string;
  lastModified?: Date;
  changeFrequency: "weekly" | "monthly";
  priority: number;
};

function learnRobots(): Metadata["robots"] {
  const indexable = isIndexable();
  return {
    index: indexable,
    follow: indexable,
    googleBot: {
      index: indexable,
      follow: indexable,
      "max-image-preview": "large",
    },
  };
}

function learnRssAlternates(): NonNullable<Metadata["alternates"]>["types"] {
  return {
    "application/rss+xml": LEARN_RSS_PATH,
  };
}

export function buildLearnIndexMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const title = `${LEARN_TITLE} · ${SITE_NAME}`;

  return {
    title: LEARN_TITLE,
    description: LEARN_DESCRIPTION,
    alternates: {
      canonical: LEARN_PATH,
      types: learnRssAlternates(),
    },
    openGraph: {
      type: "website",
      url: LEARN_PATH,
      siteName: SITE_NAME,
      title,
      description: LEARN_DESCRIPTION,
      locale: "en_US",
      images: [
        {
          url: "/branding/og-learn-v2.png",
          width: 1200,
          height: 630,
          alt: "DeBro Learn — understand what you invest in with financial education on tokenized assets and markets.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: LEARN_DESCRIPTION,
      images: ["/branding/og-learn-v2.png"],
    },
    robots: learnRobots(),
    metadataBase: new URL(siteUrl),
  };
}

export function buildEditorialPolicyMetadata(): Metadata {
  const title = `Editorial Policy · ${SITE_NAME}`;
  const description =
    "How DeBro Learn researches, reviews, updates, and corrects educational content.";

  return {
    title: "Editorial Policy",
    description,
    alternates: {
      canonical: LEARN_EDITORIAL_POLICY_PATH,
    },
    openGraph: {
      type: "website",
      url: LEARN_EDITORIAL_POLICY_PATH,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [
        {
          url: "/branding/og-learn-v2.png",
          width: 1200,
          height: 630,
          alt: "DeBro Learn — understand what you invest in with financial education on tokenized assets and markets.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/branding/og-learn-v2.png"],
    },
    robots: learnRobots(),
    metadataBase: new URL(getSiteUrl()),
  };
}

export function buildLearnArticleMetadata(article: LearnArticleSummary): Metadata {
  const siteUrl = getSiteUrl();
  const canonical = `${LEARN_PATH}/${article.slug}`;
  const title = `${article.title} · ${SITE_NAME}`;
  const image = {
    url: article.ogImage,
    width: 1200,
    height: 630,
    alt: article.coverImage.alt,
  };

  return {
    title: article.title,
    description: article.description,
    alternates: {
      canonical,
      types: learnRssAlternates(),
    },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: SITE_NAME,
      title,
      description: article.description,
      locale: "en_US",
      images: [image],
      publishedTime: `${article.publishedAt}T00:00:00.000Z`,
      ...(article.updatedAt
        ? { modifiedTime: `${article.updatedAt}T00:00:00.000Z` }
        : {}),
      authors: [article.author],
      section: article.category,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: article.description,
      images: [article.ogImage],
    },
    robots: learnRobots(),
    metadataBase: new URL(siteUrl),
  };
}

export function buildLearnArticleStructuredData(article: LearnArticleSummary) {
  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}${LEARN_PATH}/${article.slug}`;
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const siteGraph = buildStructuredData()["@graph"];

  return {
    "@context": "https://schema.org",
    "@graph": [
      ...siteGraph,
      {
        "@type": "Article",
        "@id": `${articleUrl}#article`,
        headline: article.title,
        description: article.description,
        url: articleUrl,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": articleUrl,
        },
        image: [`${siteUrl}${article.ogImage}`],
        datePublished: `${article.publishedAt}T00:00:00.000Z`,
        ...(article.updatedAt
          ? { dateModified: `${article.updatedAt}T00:00:00.000Z` }
          : {}),
        inLanguage: SITE_LOCALE,
        articleSection: article.category,
        author: {
          "@type": "Organization",
          "@id": organizationId,
          name: SITE_NAME,
        },
        publisher: {
          "@type": "Organization",
          "@id": organizationId,
          name: SITE_NAME,
          logo: `${siteUrl}/branding/debro-icon-navy.svg`,
        },
        isPartOf: { "@id": websiteId },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${articleUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${siteUrl}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: LEARN_TITLE,
            item: `${siteUrl}${LEARN_PATH}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: article.title,
            item: articleUrl,
          },
        ],
      },
    ],
  };
}

export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
