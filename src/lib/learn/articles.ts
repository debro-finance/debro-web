import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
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

function sortPublished<T extends { publishedAt: string; slug: string }>(items: T[]): T[] {
  return [...items].sort((left, right) => {
    if (left.publishedAt !== right.publishedAt) {
      return left.publishedAt < right.publishedAt ? 1 : -1;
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
  const assets: Array<{ field: string; src: string | null }> = [
    { field: "coverImage.src", src: metadata.coverImage?.src ?? null },
    { field: "ogImage", src: metadata.ogImage },
  ];

  for (const asset of assets) {
    if (!asset.src) {
      continue;
    }

    const resolved = path.resolve(publicRoot, `.${asset.src}`);
    const root = path.resolve(publicRoot);
    if (!resolved.startsWith(`${root}${path.sep}`)) {
      issues.push({
        article: metadata.slug,
        file: metadataFile,
        field: asset.field,
        message: "Asset path resolves outside the public directory.",
      });
      continue;
    }

    const exists =
      existsSync(/* turbopackIgnore: true */ resolved) &&
      statSync(/* turbopackIgnore: true */ resolved).isFile();

    if (metadata.status === "published" && !exists) {
      issues.push({
        article: metadata.slug,
        file: metadataFile,
        field: asset.field,
        message: `Published article asset does not exist: ${asset.src}`,
      });
    }

    if (metadata.status === "draft" && exists) {
      issues.push({
        article: metadata.slug,
        file: metadataFile,
        field: asset.field,
        message:
          "Draft assets must not be publicly served. Remove the public asset until the article is published.",
      });
    }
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

    if (!resolved.path.startsWith("/learn")) {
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

  if (options.checkGeneratedRegistry) {
    validateGeneratedRegistry(
      new Set(publishedRecords.map((record) => record.metadata.slug)),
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
