import { z } from "zod";

export const LEARN_SCHEMA_VERSION = 1 as const;

export const LEARN_CATEGORIES = [
  "Tokenized Assets",
  "Investing",
  "Financial Markets",
  "Blockchain",
] as const;

export const LEARN_TYPES = ["Explainer", "Guide", "Comparison"] as const;

export const LEARN_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export const LEARN_AUTHOR = "DeBro Editorial" as const;

export const LEARN_STATUSES = ["draft", "published"] as const;

export type LearnCategory = (typeof LEARN_CATEGORIES)[number];
export type LearnType = (typeof LEARN_TYPES)[number];
export type LearnLevel = (typeof LEARN_LEVELS)[number];
export type LearnStatus = (typeof LEARN_STATUSES)[number];

/**
 * Route names owned by the Learn infrastructure. Article slugs may never
 * shadow a route that the application needs to serve.
 */
export const RESERVED_LEARN_SLUGS = new Set([
  "editorial-policy",
  "rss",
  "rss.xml",
  "feed",
  "feed.xml",
  "index",
  "page",
  "api",
  "_next",
  "sitemap",
  "sitemap.xml",
  "robots",
  "robots.txt",
]);

export const LEARN_APPROVED_ASSET_DIRECTORIES = {
  cover: "/learn/covers/",
  diagram: "/learn/diagrams/",
  og: "/learn/og/",
} as const;

export const LEARN_COVER_EXTENSIONS = [".webp", ".avif", ".png", ".jpg", ".jpeg"] as const;
export const LEARN_OG_EXTENSIONS = [".png", ".webp", ".jpg", ".jpeg"] as const;
export const LEARN_DIAGRAM_EXTENSIONS = [".webp", ".avif", ".png", ".jpg", ".jpeg", ".svg"] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SOURCE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isLearnSlug(value: string): boolean {
  return SLUG_PATTERN.test(value) && value.length >= 3 && value.length <= 80;
}

export function isReservedLearnSlug(value: string): boolean {
  return RESERVED_LEARN_SLUGS.has(value);
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    year < 1970 ||
    year > 9999
  ) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function todayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isSafeLearnAssetPath(
  value: string,
  kind: keyof typeof LEARN_APPROVED_ASSET_DIRECTORIES,
): boolean {
  const directory = LEARN_APPROVED_ASSET_DIRECTORIES[kind];
  const extensions =
    kind === "cover"
      ? LEARN_COVER_EXTENSIONS
      : kind === "og"
        ? LEARN_OG_EXTENSIONS
        : LEARN_DIAGRAM_EXTENSIONS;

  if (!value.startsWith(directory) || value.length <= directory.length) {
    return false;
  }

  if (
    value.includes("\\") ||
    value.includes("?") ||
    value.includes("#") ||
    value.includes("%") ||
    value.includes("..") ||
    value.includes("//")
  ) {
    return false;
  }

  const filename = value.slice(directory.length);
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(filename)) {
    return false;
  }

  return extensions.some((extension) => filename.endsWith(extension));
}

const learnSlugSchema = z
  .string()
  .min(3, "Slugs must contain at least three characters.")
  .max(80, "Slugs must contain at most 80 characters.")
  .regex(SLUG_PATTERN, "Slugs must be lowercase kebab-case.")
  .refine((value) => !isReservedLearnSlug(value), "This slug is reserved by Learn infrastructure.");

const isoDateSchema = z
  .string()
  .refine(isValidIsoDate, "Use a valid ISO date in YYYY-MM-DD format.");

const nullableDateSchema = z.union([isoDateSchema, z.null()]);

const coverImageSchema = z
  .object({
    src: z.string().min(1),
    alt: z.string().trim().min(1, "Cover alternative text is required."),
  })
  .strict();

export const learnSourceSchema = z
  .object({
    id: z
      .string()
      .min(3, "Source identifiers must contain at least three characters.")
      .max(64, "Source identifiers must contain at most 64 characters.")
      .regex(SOURCE_ID_PATTERN, "Source identifiers must be lowercase kebab-case."),
    title: z.string().trim().min(1, "Source title is required.").max(300),
    publisher: z.string().trim().min(1, "Source publisher is required.").max(200),
    url: z
      .url("Source URL must be a valid absolute URL.")
      .refine(
        (value) => value.startsWith("https://") || value.startsWith("http://"),
        "Source URL must use http or https.",
      ),
    accessedAt: isoDateSchema,
  })
  .strict();

const baseMetadataSchema = z
  .object({
    schemaVersion: z.literal(LEARN_SCHEMA_VERSION),
    slug: learnSlugSchema,
    title: z.string().trim().min(1, "Title is required.").max(140),
    description: z.string().trim().max(320).default(""),
    category: z.enum(LEARN_CATEGORIES),
    type: z.enum(LEARN_TYPES),
    level: z.enum(LEARN_LEVELS),
    author: z.literal(LEARN_AUTHOR),
    status: z.enum(LEARN_STATUSES),
    publishedAt: nullableDateSchema,
    updatedAt: nullableDateSchema,
    coverImage: z.union([coverImageSchema, z.null()]),
    ogImage: z.string().min(1).nullable(),
    relatedArticles: z.array(learnSlugSchema).max(6).default([]),
    sources: z.array(learnSourceSchema).max(50).default([]),
  })
  .strict();

export const learnMetadataSchema = baseMetadataSchema.superRefine((metadata, context) => {
  const published = metadata.status === "published";

  if (metadata.coverImage) {
    if (!isSafeLearnAssetPath(metadata.coverImage.src, "cover")) {
      context.addIssue({
        code: "custom",
        path: ["coverImage", "src"],
        message: "Cover image must be a local file under /learn/covers/.",
      });
    }
  } else if (published) {
    context.addIssue({
      code: "custom",
      path: ["coverImage"],
      message: "Published articles require a cover image.",
    });
  }

  if (metadata.ogImage !== null && !isSafeLearnAssetPath(metadata.ogImage, "og")) {
    context.addIssue({
      code: "custom",
      path: ["ogImage"],
      message: "Open Graph image must be a local file under /learn/og/.",
    });
  } else if (metadata.ogImage === null && published) {
    context.addIssue({
      code: "custom",
      path: ["ogImage"],
      message: "Published articles require an Open Graph image.",
    });
  }

  if (published) {
    if (metadata.description.length < 20) {
      context.addIssue({
        code: "custom",
        path: ["description"],
        message: "Published articles require a meaningful meta description.",
      });
    }

    if (metadata.publishedAt === null) {
      context.addIssue({
        code: "custom",
        path: ["publishedAt"],
        message: "Published articles require a publication date.",
      });
    }

    if (metadata.coverImage && metadata.coverImage.alt.trim().length < 10) {
      context.addIssue({
        code: "custom",
        path: ["coverImage", "alt"],
        message: "Published cover alternative text must be descriptive.",
      });
    }

    if (metadata.sources.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["sources"],
        message: "Published articles require at least one verifiable source.",
      });
    }
  }

  const seenRelated = new Set<string>();
  for (const [index, related] of metadata.relatedArticles.entries()) {
    if (related === metadata.slug) {
      context.addIssue({
        code: "custom",
        path: ["relatedArticles", index],
        message: "An article cannot relate to itself.",
      });
    }
    if (seenRelated.has(related)) {
      context.addIssue({
        code: "custom",
        path: ["relatedArticles", index],
        message: "Related articles must not contain duplicates.",
      });
    }
    seenRelated.add(related);
  }

  const seenSources = new Set<string>();
  for (const [index, source] of metadata.sources.entries()) {
    if (seenSources.has(source.id)) {
      context.addIssue({
        code: "custom",
        path: ["sources", index, "id"],
        message: "Source identifiers must be unique within an article.",
      });
    }
    seenSources.add(source.id);
  }

  if (metadata.publishedAt && metadata.updatedAt && metadata.updatedAt < metadata.publishedAt) {
    context.addIssue({
      code: "custom",
      path: ["updatedAt"],
      message: "The update date cannot precede the publication date.",
    });
  }
});

export type LearnMetadata = z.infer<typeof learnMetadataSchema>;
export type LearnSource = z.infer<typeof learnSourceSchema>;
export type LearnCoverImage = z.infer<typeof coverImageSchema>;

export type LearnIssue = {
  article?: string;
  file: string;
  field?: string;
  line?: number;
  message: string;
};

export class LearnContentValidationError extends Error {
  readonly issues: LearnIssue[];

  constructor(issues: LearnIssue[]) {
    super(
      [
        "Learn content validation failed:",
        ...issues.map((issue) => {
          const location = issue.line ? `${issue.file}:${issue.line}` : issue.file;
          const field = issue.field ? ` [${issue.field}]` : "";
          const article = issue.article ? ` (${issue.article})` : "";
          return `- ${location}${field}${article}: ${issue.message}`;
        }),
      ].join("\n"),
    );
    this.name = "LearnContentValidationError";
    this.issues = issues;
  }
}
