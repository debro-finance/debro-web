import {
  existsSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import path from "node:path";

import {
  LearnContentValidationError,
  learnMetadataSchema,
  todayIsoDate,
  type LearnIssue,
  type LearnMetadata,
  type LearnSource,
} from "./schema";
import {
  collectUnreferencedPublicLearnAssets,
  validateLearnAssetReference,
} from "./assets";
import {
  resolveLearnInternalLink,
  validateLearnMdx,
  type MdxValidationResult,
} from "./mdx";
import type { TableOfContentsEntry } from "./table-of-contents";

export type LearnArticleSummary = {
  slug: string;
  title: string;
  description: string;
  category: LearnMetadata["category"];
  type: LearnMetadata["type"];
  level: LearnMetadata["level"];
  author: LearnMetadata["author"];
  publishedAt: string;
  updatedAt: string | null;
  coverImage: NonNullable<LearnMetadata["coverImage"]>;
  ogImage: string;
  relatedArticles: string[];
  sources: LearnSource[];
  readingTimeMinutes: number;
};

export type LearnArticle = LearnArticleSummary & {
  content: string;
  tableOfContents: TableOfContentsEntry[];
};

type LearnRecord = {
  metadataFile: string;
  contentFile: string;
  metadata: LearnMetadata;
  content: string;
  mdx: MdxValidationResult;
};

export type LearnRegistryOptions = {
  contentRoot?: string;
  publicRoot?: string;
  generatedRegistryPath?: string;
  checkGeneratedRegistry?: boolean;
  now?: Date;
};

export type LearnRegistry = {
  publishedArticles: LearnArticleSummary[];
  latestPublishedArticle: LearnArticleSummary | null;
  getPublishedArticles: () => LearnArticleSummary[];
  getPublishedArticlesForListing: () => LearnArticleSummary[];
  getPublishedArticleBySlug: (slug: string) => LearnArticle | null;
  getLatestPublishedArticle: () => LearnArticleSummary | null;
  getRelatedArticles: (slug: string) => LearnArticleSummary[];
};

const DEFAULT_CONTENT_ROOT = path.join(process.cwd(), "content", "learn");
const DEFAULT_PUBLIC_ROOT = path.join(process.cwd(), "public");
const DEFAULT_GENERATED_REGISTRY = path.join(
  process.cwd(),
  "src",
  "lib",
  "learn",
  "generated-registry.ts",
);

function toSummary(record: LearnRecord): LearnArticleSummary {
  const { metadata, mdx } = record;
  if (metadata.status !== "published" || !metadata.publishedAt || !metadata.coverImage || !metadata.ogImage) {
    throw new Error(`Attempted to summarize unpublished article "${metadata.slug}".`);
  }

  return {
    slug: metadata.slug,
    title: metadata.title,
    description: metadata.description,
    category: metadata.category,
    type: metadata.type,
    level: metadata.level,
    author: metadata.author,
    publishedAt: metadata.publishedAt,
    updatedAt: metadata.updatedAt,
    coverImage: metadata.coverImage,
    ogImage: metadata.ogImage,
    relatedArticles: [...metadata.relatedArticles],
    sources: metadata.sources.map((source) => ({ ...source })),
    readingTimeMinutes: mdx.readingTimeMinutes,
  };
}

function toArticle(record: LearnRecord): LearnArticle {
  return {
    ...toSummary(record),
    content: record.content,
    tableOfContents: record.mdx.tableOfContents.map((entry) => ({ ...entry })),
  };
}

/**
 * Preferred reading order for the initial editorial collection. It is only
 * used to break ties between these articles when their publication dates are
 * identical; publication date remains the primary sort key.
 */
const INITIAL_COLLECTION_ORDER = [
  "what-are-tokenized-stocks",
  "tokenized-stocks-vs-traditional-stocks",
  "do-tokenized-stocks-pay-dividends",
] as const;

const INITIAL_COLLECTION_RANK = new Map<string, number>(
  INITIAL_COLLECTION_ORDER.map((slug, index) => [slug, index]),
);

function sortPublished<T extends { publishedAt: string; slug: string }>(items: T[]): T[] {
  return [...items].sort((left, right) => {
    if (left.publishedAt !== right.publishedAt) {
      return left.publishedAt < right.publishedAt ? 1 : -1;
    }

    // Initial-collection articles sort first in their approved reading order.
    // Every other same-date article follows, sorted by slug ascending. Both
    // branches are keyed independently of the pair being compared, so the
    // ordering stays transitive no matter which two articles are compared.
    const leftRank = INITIAL_COLLECTION_RANK.get(left.slug);
    const rightRank = INITIAL_COLLECTION_RANK.get(right.slug);
    if (leftRank !== undefined || rightRank !== undefined) {
      if (leftRank === undefined) {
        return 1;
      }
      if (rightRank === undefined) {
        return -1;
      }
      if (leftRank !== rightRank) {
        return leftRank - rightRank;
      }
    }

    if (left.slug !== right.slug) {
      return left.slug < right.slug ? -1 : 1;
    }
    return 0;
  });
}

function collectPublicAssetIssues(
  metadata: LearnMetadata,
  publicRoot: string,
  metadataFile: string,
  issues: LearnIssue[],
): void {
  const assets: Array<{
    field: string;
    src: string | null;
    alt: string | null;
    kinds: Array<"cover" | "diagram" | "og">;
  }> = [
    {
      field: "coverImage.src",
      src: metadata.coverImage?.src ?? null,
      alt: metadata.coverImage?.alt ?? null,
      kinds: ["cover"],
    },
    {
      field: "ogImage",
      src: metadata.ogImage,
      alt: null,
      kinds: ["og"],
    },
  ];

  for (const asset of assets) {
    if (!asset.src) {
      continue;
    }
    issues.push(
      ...validateLearnAssetReference(asset.src, asset.alt, {
        article: metadata.slug,
        file: metadataFile,
        field: asset.field,
        publicRoot,
        published: metadata.status === "published",
        allowedKinds: asset.kinds,
        requireAlt: Boolean(asset.alt),
      }),
    );
  }
}

function validateInternalLinks(
  record: LearnRecord,
  publishedBySlug: Map<string, LearnRecord>,
  issues: LearnIssue[],
): void {
  if (record.metadata.status !== "published") {
    return;
  }

  const currentAnchors = new Set([
    ...record.mdx.tableOfContents.map((entry) => entry.id),
    ...record.metadata.sources.map((source) => `source-${source.id}`),
    "article-sources",
  ]);

  for (const link of record.mdx.internalLinks) {
    const resolved = resolveLearnInternalLink(link.href);

    if (resolved.kind === "anchor") {
      if (resolved.anchor === "main") {
        continue;
      }
      if (!currentAnchors.has(resolved.anchor)) {
        issues.push({
          article: record.metadata.slug,
          file: record.contentFile,
          field: "link",
          line: link.line,
          message: `Internal anchor "${link.href}" does not resolve to a heading or source in this article.`,
        });
      }
      continue;
    }

    if (resolved.path === "/" || resolved.path === "/waitlist-privacy") {
      if (
        resolved.anchor &&
        !["how-it-works", "why-debro", "security", "faq", "waitlist", "main"].includes(
          resolved.anchor,
        )
      ) {
        issues.push({
          article: record.metadata.slug,
          file: record.contentFile,
          field: "link",
          line: link.line,
          message: `Internal institutional link "${link.href}" targets an unknown homepage anchor.`,
        });
      }
      continue;
    }

    if (resolved.path === "" || !resolved.path.startsWith("/")) {
      issues.push({
        article: record.metadata.slug,
        file: record.contentFile,
        field: "link",
        line: link.line,
        message: `Internal link "${link.href}" does not match a supported route.`,
      });
      continue;
    }

    if (!resolved.path.startsWith("/learn")) {
      issues.push({
        article: record.metadata.slug,
        file: record.contentFile,
        field: "link",
        line: link.line,
        message: `Internal link "${link.href}" targets an unsupported institutional route.`,
      });
      continue;
    }

    if (
      resolved.path === "/learn" ||
      resolved.path === "/learn/" ||
      resolved.path === "/learn/editorial-policy" ||
      resolved.path === "/learn/editorial-policy/" ||
      resolved.path === "/learn/rss.xml"
    ) {
      continue;
    }

    const match = resolved.path.match(/^\/learn\/([^/]+)\/?$/);
    if (!match) {
      issues.push({
        article: record.metadata.slug,
        file: record.contentFile,
        field: "link",
        line: link.line,
        message: `Internal Learn link "${link.href}" does not match a supported route.`,
      });
      continue;
    }

    const targetSlug = match[1];
    const target = targetSlug ? publishedBySlug.get(targetSlug) : undefined;

    if (!target) {
      issues.push({
        article: record.metadata.slug,
        file: record.contentFile,
        field: "link",
        line: link.line,
        message: `Internal Learn link "${link.href}" targets an unpublished or unknown article.`,
      });
      continue;
    }

    if (resolved.anchor) {
      const targetAnchors = new Set([
        ...target.mdx.tableOfContents.map((entry) => entry.id),
        ...target.metadata.sources.map((source) => `source-${source.id}`),
        "article-sources",
      ]);
      if (!targetAnchors.has(resolved.anchor)) {
        issues.push({
          article: record.metadata.slug,
          file: record.contentFile,
          field: "link",
          line: link.line,
          message: `Internal Learn link "${link.href}" targets an unknown anchor.`,
        });
      }
    }
  }
}

function validateRelatedArticles(
  record: LearnRecord,
  publishedBySlug: Map<string, LearnRecord>,
  metadataFile: string,
  issues: LearnIssue[],
): void {
  if (record.metadata.status !== "published") {
    return;
  }

  for (const [index, slug] of record.metadata.relatedArticles.entries()) {
    if (!publishedBySlug.has(slug)) {
      issues.push({
        article: record.metadata.slug,
        file: metadataFile,
        field: `relatedArticles.${index}`,
        message: `Related article "${slug}" is not published.`,
      });
    }
  }
}

function validateGeneratedRegistry(
  publishedSlugs: Set<string>,
  contentRoot: string,
  generatedRegistryPath: string,
  issues: LearnIssue[],
): void {
  if (!existsSync(/* turbopackIgnore: true */ generatedRegistryPath)) {
    issues.push({
      file: path.relative(process.cwd(), generatedRegistryPath),
      message: "Generated article registry is missing. Run npm run learn:registry.",
    });
    return;
  }

  const generated = readFileSync(generatedRegistryPath, "utf8");
  const matches = generated.matchAll(/content\/learn\/([a-z0-9-]+)\/article\.mdx/g);
  const generatedSlugs = new Set(
    Array.from(matches, (match) => match[1]).filter(
      (slug): slug is string => typeof slug === "string" && slug.length > 0,
    ),
  );

  for (const slug of publishedSlugs) {
    if (!generatedSlugs.has(slug)) {
      issues.push({
        file: path.relative(process.cwd(), generatedRegistryPath),
        field: "registry",
        message: `Generated registry is stale: missing published article "${slug}". Run npm run learn:registry.`,
      });
    }
  }

  for (const slug of generatedSlugs) {
    if (!publishedSlugs.has(slug)) {
      issues.push({
        file: path.relative(process.cwd(), generatedRegistryPath),
        field: "registry",
        message: `Generated registry contains unpublished or unknown article "${slug}". Run npm run learn:registry.`,
      });
    }
  }

  const sortedSlugs = Array.from(publishedSlugs).sort();
  const imports = sortedSlugs.map((slug) => {
    const articlePath = path.join(
      contentRoot,
      slug,
      "article.mdx",
    );
    let relative = path
      .relative(path.dirname(generatedRegistryPath), articlePath)
      .split(path.sep)
      .join("/");
    if (!relative.startsWith(".")) {
      relative = `./${relative}`;
    }
    return `  ${JSON.stringify(slug)}: () => import(${JSON.stringify(relative)}),`;
  });

  const expected = `// @generated by scripts/generate-learn-registry.mjs. Do not edit manually.
// Run "npm run learn:registry" after changing the published article set.
import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";

type GeneratedMdxModule = {
  default: ComponentType<{ components?: MDXComponents }>;
};

export const generatedArticleLoaders: Record<string, () => Promise<GeneratedMdxModule>> = {
${imports.join("\n")}
};
`;

  if (generated !== expected) {
    issues.push({
      file: path.relative(process.cwd(), generatedRegistryPath),
      field: "registry",
      message:
        "Generated registry does not exactly match the published article set. Run npm run learn:registry.",
    });
  }
}

export function createLearnRegistry(options: LearnRegistryOptions = {}): LearnRegistry {
  const contentRoot = path.resolve(
    /* turbopackIgnore: true */ options.contentRoot ?? DEFAULT_CONTENT_ROOT,
  );
  const publicRoot = path.resolve(
    /* turbopackIgnore: true */ options.publicRoot ?? DEFAULT_PUBLIC_ROOT,
  );
  const generatedRegistryPath = path.resolve(
    /* turbopackIgnore: true */ options.generatedRegistryPath ??
      DEFAULT_GENERATED_REGISTRY,
  );
  const today = todayIsoDate(options.now ?? new Date());
  const issues: LearnIssue[] = [];
  const records: LearnRecord[] = [];
  const slugLocations = new Map<string, string>();

  const directoryNames = existsSync(/* turbopackIgnore: true */ contentRoot)
    ? readdirSync(/* turbopackIgnore: true */ contentRoot, {
          withFileTypes: true,
        })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
        .map((entry) => entry.name)
        .sort()
    : [];

  for (const directoryName of directoryNames) {
    const directoryPath = path.join(contentRoot, directoryName);
    const metadataFile = path.join(directoryPath, "metadata.json");
    const contentFile = path.join(directoryPath, "article.mdx");
    const relativeMetadata = path.relative(process.cwd(), metadataFile);
    const relativeContent = path.relative(process.cwd(), contentFile);

    if (!existsSync(/* turbopackIgnore: true */ metadataFile)) {
      issues.push({
        article: directoryName,
        file: relativeMetadata,
        message: "Each article directory must contain metadata.json.",
      });
      continue;
    }

    if (!existsSync(/* turbopackIgnore: true */ contentFile)) {
      issues.push({
        article: directoryName,
        file: relativeContent,
        message: "Each article directory must contain article.mdx.",
      });
      continue;
    }

    let rawMetadata: unknown;
    try {
      rawMetadata = JSON.parse(readFileSync(metadataFile, "utf8"));
    } catch (error) {
      issues.push({
        article: directoryName,
        file: relativeMetadata,
        message: `metadata.json is not valid JSON: ${
          error instanceof Error ? error.message : "unknown error"
        }`,
      });
      continue;
    }

    const parsed = learnMetadataSchema.safeParse(rawMetadata);
    if (!parsed.success) {
      for (const zodIssue of parsed.error.issues) {
        issues.push({
          article: directoryName,
          file: relativeMetadata,
          field: zodIssue.path.join(".") || undefined,
          message: zodIssue.message,
        });
      }
      continue;
    }

    const metadata = parsed.data;

    if (directoryName !== metadata.slug) {
      issues.push({
        article: metadata.slug,
        file: relativeMetadata,
        field: "slug",
        message: `Metadata slug "${metadata.slug}" does not match its directory "${directoryName}".`,
      });
    }

    const previousLocation = slugLocations.get(metadata.slug);
    if (previousLocation) {
      issues.push({
        article: metadata.slug,
        file: relativeMetadata,
        field: "slug",
        message: `Duplicate article slug "${metadata.slug}" also declared in ${previousLocation}.`,
      });
    } else {
      slugLocations.set(metadata.slug, relativeMetadata);
    }

    if (metadata.publishedAt && metadata.publishedAt > today) {
      issues.push({
        article: metadata.slug,
        file: relativeMetadata,
        field: "publishedAt",
        message: "Publication dates cannot be in the future.",
      });
    }

    if (metadata.updatedAt && metadata.updatedAt > today) {
      issues.push({
        article: metadata.slug,
        file: relativeMetadata,
        field: "updatedAt",
        message: "Update dates cannot be in the future.",
      });
    }

    collectPublicAssetIssues(metadata, publicRoot, relativeMetadata, issues);

    const content = readFileSync(contentFile, "utf8");
    const mdx = validateLearnMdx(content, {
      articleSlug: metadata.slug,
      file: relativeContent,
      published: metadata.status === "published",
      sources: metadata.sources,
      publicRoot,
    });
    issues.push(...mdx.issues);

    records.push({
      metadataFile: relativeMetadata,
      contentFile: relativeContent,
      metadata,
      content,
      mdx,
    });
  }

  const publishedRecords = records.filter(
    (record) => record.metadata.status === "published",
  );
  const publishedBySlug = new Map(
    publishedRecords.map((record) => [record.metadata.slug, record]),
  );

  for (const record of publishedRecords) {
    validateRelatedArticles(record, publishedBySlug, record.metadataFile, issues);
    validateInternalLinks(record, publishedBySlug, issues);
  }

  const referencedAssets = new Set<string>();
  for (const record of publishedRecords) {
    if (record.metadata.coverImage) {
      referencedAssets.add(record.metadata.coverImage.src);
    }
    if (record.metadata.ogImage) {
      referencedAssets.add(record.metadata.ogImage);
    }
    for (const imageSource of record.mdx.imageSources) {
      referencedAssets.add(imageSource);
    }
  }
  collectUnreferencedPublicLearnAssets(publicRoot, referencedAssets, issues);

  if (options.checkGeneratedRegistry) {
    validateGeneratedRegistry(
      new Set(publishedRecords.map((record) => record.metadata.slug)),
      contentRoot,
      generatedRegistryPath,
      issues,
    );
  }

  if (issues.length > 0) {
    throw new LearnContentValidationError(issues);
  }

  const publishedArticles = sortPublished(publishedRecords.map(toSummary));
  const latestPublishedArticle = publishedArticles[0] ?? null;
  const publishedArticleBySlug = new Map(
    publishedRecords.map((record) => [record.metadata.slug, record]),
  );

  return {
    publishedArticles,
    latestPublishedArticle,
    getPublishedArticles: () => [...publishedArticles],
    getPublishedArticlesForListing: () =>
      publishedArticles.filter((article) => article.slug !== latestPublishedArticle?.slug),
    getPublishedArticleBySlug: (slug: string) => {
      const record = publishedArticleBySlug.get(slug);
      return record ? toArticle(record) : null;
    },
    getLatestPublishedArticle: () => latestPublishedArticle,
    getRelatedArticles: (slug: string) => {
      const record = publishedArticleBySlug.get(slug);
      if (!record) {
        return [];
      }

      return record.metadata.relatedArticles
        .map((relatedSlug) => publishedArticleBySlug.get(relatedSlug))
        .filter((related): related is LearnRecord => Boolean(related))
        .map(toSummary);
    },
  };
}

let defaultRegistry: LearnRegistry | undefined;

export function getLearnRegistry(): LearnRegistry {
  defaultRegistry ??= createLearnRegistry();
  return defaultRegistry;
}

export function resetLearnRegistryForTests(): void {
  defaultRegistry = undefined;
}

export function getPublishedArticles(): LearnArticleSummary[] {
  return getLearnRegistry().getPublishedArticles();
}

export function getPublishedArticlesForListing(): LearnArticleSummary[] {
  return getLearnRegistry().getPublishedArticlesForListing();
}

export function getPublishedArticleBySlug(slug: string): LearnArticle | null {
  return getLearnRegistry().getPublishedArticleBySlug(slug);
}

export function getLatestPublishedArticle(): LearnArticleSummary | null {
  return getLearnRegistry().getLatestPublishedArticle();
}

export function getRelatedArticles(slug: string): LearnArticleSummary[] {
  return getLearnRegistry().getRelatedArticles(slug);
}
