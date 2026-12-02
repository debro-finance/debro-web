import { existsSync, statSync } from "node:fs";
import path from "node:path";
import type { Link, Root } from "mdast";
import type {
  MdxJsxAttribute,
  MdxJsxFlowElement,
  MdxJsxTextElement,
} from "mdast-util-mdx";
import { unified } from "unified";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";

import {
  isSafeLearnAssetPath,
  type LearnIssue,
  type LearnSource,
} from "./schema";
import { countReadableWords, calculateReadingTime } from "./reading-time";
import {
  extractTableOfContents,
  type TableOfContentsEntry,
} from "./table-of-contents";

export const LEARN_EDITORIAL_COMPONENTS = [
  "KeyTakeaways",
  "EditorialNote",
  "Figure",
  "Citation",
] as const;

export type LearnEditorialComponent = (typeof LEARN_EDITORIAL_COMPONENTS)[number];

const COMPONENT_PROPERTIES: Record<LearnEditorialComponent, Set<string>> = {
  KeyTakeaways: new Set(["title"]),
  EditorialNote: new Set(["title"]),
  Figure: new Set(["src", "alt", "caption"]),
  Citation: new Set(["source"]),
};

export type InternalLearnLink = {
  href: string;
  line?: number;
};

export type MdxValidationResult = {
  tree: Root;
  tableOfContents: TableOfContentsEntry[];
  readingTimeMinutes: number;
  wordCount: number;
  internalLinks: InternalLearnLink[];
  citationSourceIds: string[];
  issues: LearnIssue[];
};

export type MdxValidationOptions = {
  articleSlug: string;
  file: string;
  published: boolean;
  sources: LearnSource[];
  publicRoot: string;
};

function issue(
  options: MdxValidationOptions,
  message: string,
  line?: number,
  field?: string,
): LearnIssue {
  return {
    article: options.articleSlug,
    file: options.file,
    field,
    line,
    message,
  };
}

export function parseLearnMdx(source: string): Root {
  return unified().use(remarkParse).use(remarkMdx).use(remarkGfm).parse(source) as Root;
}

function hasYamlFrontmatter(source: string): boolean {
  const firstLine = source.split(/\r?\n/).find((line) => line.trim().length > 0);
  return firstLine?.trim() === "---";
}

function getLine(node: { position?: { start: { line: number } } }): number | undefined {
  return node.position?.start.line;
}

function isExternalScheme(value: string): boolean {
  return /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value);
}

function validateLinkUrl(
  href: string,
  options: MdxValidationOptions,
  line: number | undefined,
  internalLinks: InternalLearnLink[],
): LearnIssue | undefined {
  const value = href.trim();

  if (value.length === 0) {
    return issue(options, "Links must include a destination.", line, "href");
  }

  if (value.startsWith("//")) {
    return issue(options, "Protocol-relative URLs are not allowed.", line, "href");
  }

  if (value.startsWith("#")) {
    internalLinks.push({ href: value, line });
    return undefined;
  }

  if (value.startsWith("/")) {
    internalLinks.push({ href: value, line });
    return undefined;
  }

  if (isExternalScheme(value)) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return issue(options, `Invalid link URL "${value}".`, line, "href");
    }

    if (!["https:", "http:", "mailto:"].includes(url.protocol)) {
      return issue(
        options,
        `Unsafe URL scheme "${url.protocol}" is not allowed.`,
        line,
        "href",
      );
    }

    return undefined;
  }

  return issue(
    options,
    "Links must use an absolute URL, a root-relative path, or a heading anchor.",
    line,
    "href",
  );
}

function validateImage(
  src: string,
  alt: string | null | undefined,
  options: MdxValidationOptions,
  line: number | undefined,
): LearnIssue | undefined {
  if (!src) {
    return issue(options, "Images must include a source.", line, "src");
  }

  if (!alt || alt.trim().length === 0) {
    return issue(options, "Images must include alternative text.", line, "alt");
  }

  if (
    !isSafeLearnAssetPath(src, "diagram") &&
    !isSafeLearnAssetPath(src, "cover")
  ) {
    return issue(
      options,
      "Article images must be local files under /learn/diagrams/ or /learn/covers/.",
      line,
      "src",
    );
  }

  const publicPath = path.resolve(options.publicRoot, `.${src}`);
  const publicRoot = path.resolve(options.publicRoot);
  const insidePublicRoot = publicPath.startsWith(`${publicRoot}${path.sep}`);
  const exists =
    insidePublicRoot &&
    existsSync(/* turbopackIgnore: true */ publicPath) &&
    statSync(/* turbopackIgnore: true */ publicPath).isFile();

  if (options.published && !exists) {
    return issue(
      options,
      `Published article image does not exist: ${src}`,
      line,
      "src",
    );
  }

  if (!options.published && exists) {
    return issue(
      options,
      "Draft article images must not be publicly served. Remove the public asset until the article is published.",
      line,
      "src",
    );
  }

  return undefined;
}

function isAllowedComponent(name: string | null | undefined): name is LearnEditorialComponent {
  return (
    typeof name === "string" &&
    (LEARN_EDITORIAL_COMPONENTS as readonly string[]).includes(name)
  );
}

function validateComponent(
  node: MdxJsxFlowElement | MdxJsxTextElement,
  options: MdxValidationOptions,
  citationSourceIds: string[],
): LearnIssue[] {
  const issues: LearnIssue[] = [];
  const line = getLine(node);
  const name = node.name;

  if (!isAllowedComponent(name)) {
    issues.push(
      issue(
        options,
        `Component <${name ?? "Fragment"}> is not in the Learn editorial component allowlist.`,
        line,
        "component",
      ),
    );
    return issues;
  }

  const allowedProperties = COMPONENT_PROPERTIES[name];
  const values = new Map<string, string>();

  for (const attribute of node.attributes) {
    if (attribute.type === "mdxJsxExpressionAttribute") {
      issues.push(
        issue(options, "Spread or expression attributes are not allowed.", line, "component"),
      );
      continue;
    }

    const jsxAttribute = attribute as MdxJsxAttribute;
    if (jsxAttribute.name.startsWith("on")) {
      issues.push(
        issue(
          options,
          `Event handler property "${jsxAttribute.name}" is not allowed.`,
          line,
          "component",
        ),
      );
      continue;
    }

    if (!allowedProperties.has(jsxAttribute.name)) {
      issues.push(
        issue(
          options,
          `Property "${jsxAttribute.name}" is not allowed on <${name}>.`,
          line,
          "component",
        ),
      );
      continue;
    }

    if (typeof jsxAttribute.value !== "string") {
      issues.push(
        issue(
          options,
          `Property "${jsxAttribute.name}" must be a static string.`,
          line,
          "component",
        ),
      );
      continue;
    }

    values.set(jsxAttribute.name, jsxAttribute.value);
  }

  if (name === "Figure") {
    const src = values.get("src");
    const alt = values.get("alt");
    if (!src) {
      issues.push(issue(options, "Figure requires a static src property.", line, "Figure.src"));
    }
    if (!alt) {
      issues.push(issue(options, "Figure requires a static alt property.", line, "Figure.alt"));
    }
    if (src && !isSafeLearnAssetPath(src, "diagram") && !isSafeLearnAssetPath(src, "cover")) {
      issues.push(
        issue(
          options,
          "Figure src must be a local file under /learn/diagrams/ or /learn/covers/.",
          line,
          "Figure.src",
        ),
      );
    }
    if (src && options.published) {
      const publicPath = path.resolve(options.publicRoot, `.${src}`);
      const publicRoot = path.resolve(options.publicRoot);
      if (
        !publicPath.startsWith(`${publicRoot}${path.sep}`) ||
        !existsSync(/* turbopackIgnore: true */ publicPath) ||
        !statSync(/* turbopackIgnore: true */ publicPath).isFile()
      ) {
        issues.push(
          issue(options, `Published Figure image does not exist: ${src}`, line, "Figure.src"),
        );
      }
    }
    if (src && !options.published) {
      const publicPath = path.resolve(options.publicRoot, `.${src}`);
      const publicRoot = path.resolve(options.publicRoot);
      if (
        publicPath.startsWith(`${publicRoot}${path.sep}`) &&
        existsSync(/* turbopackIgnore: true */ publicPath) &&
        statSync(/* turbopackIgnore: true */ publicPath).isFile()
      ) {
        issues.push(
          issue(
            options,
            "Draft Figure images must not be publicly served. Remove the public asset until the article is published.",
            line,
            "Figure.src",
          ),
        );
      }
    }
    if (node.children.length > 0) {
      issues.push(
        issue(options, "Figure must be self-closing; use the caption property.", line, "Figure"),
      );
    }
  }

  if (name === "Citation") {
    const source = values.get("source");
    if (!source) {
      issues.push(
        issue(options, "Citation requires a static source identifier.", line, "Citation.source"),
      );
    } else {
      citationSourceIds.push(source);
      if (!options.sources.some((item) => item.id === source)) {
        issues.push(
          issue(
            options,
            `Citation references undeclared source "${source}".`,
            line,
            "Citation.source",
          ),
        );
      }
    }
    if (node.children.length > 0) {
      issues.push(
        issue(options, "Citation must be self-closing.", line, "Citation"),
      );
    }
  }

  return issues;
}

export function validateLearnMdx(
  source: string,
  options: MdxValidationOptions,
): MdxValidationResult {
  const issues: LearnIssue[] = [];
  const internalLinks: InternalLearnLink[] = [];
  const citationSourceIds: string[] = [];
  let tree: Root;

  try {
    tree = parseLearnMdx(source);
  } catch (error) {
    return {
      tree: { type: "root", children: [] },
      tableOfContents: [],
      readingTimeMinutes: 1,
      wordCount: 0,
      internalLinks,
      citationSourceIds,
      issues: [
        issue(
          options,
          `MDX could not be parsed: ${error instanceof Error ? error.message : "unknown error"}`,
        ),
      ],
    };
  }

  if (hasYamlFrontmatter(source)) {
    issues.push(
      issue(
        options,
        "YAML frontmatter is not supported; use metadata.json for editorial metadata.",
      ),
    );
  }

  const toc = extractTableOfContents(tree);
  for (const headingIssue of toc.issues) {
    issues.push(issue(options, headingIssue.message, headingIssue.line));
  }

  const reservedAnchors = new Map<string, string>([
    ["article-sources", "the article sources section"],
    ["article-toc-heading", "the table of contents"],
    ["main", "the main landmark"],
  ]);
  for (const source of options.sources) {
    reservedAnchors.set(`source-${source.id}`, `the source "${source.id}"`);
  }
  for (const heading of toc.headings) {
    const reserved = reservedAnchors.get(heading.id);
    if (reserved) {
      issues.push(
        issue(
          options,
          `Heading anchor "${heading.id}" collides with ${reserved}.`,
          heading.line,
        ),
      );
    }
  }

  visit(tree, (node) => {
    const line = getLine(node);

    switch (node.type) {
      case "mdxjsEsm":
        issues.push(
          issue(options, "Imports and exports are not allowed in article MDX.", line),
        );
        return;
      case "mdxFlowExpression":
      case "mdxTextExpression":
        issues.push(
          issue(options, "JavaScript expressions are not allowed in article MDX.", line),
        );
        return;
      case "html":
        issues.push(issue(options, "Raw HTML is not allowed in article MDX.", line));
        return;
      case "mdxJsxFlowElement":
      case "mdxJsxTextElement":
        issues.push(...validateComponent(node, options, citationSourceIds));
        return;
      case "link": {
        const link = node as Link;
        const linkIssue = validateLinkUrl(link.url, options, line, internalLinks);
        if (linkIssue) {
          issues.push(linkIssue);
        }
        return;
      }
      case "image": {
        const imageIssue = validateImage(node.url, node.alt, options, line);
        if (imageIssue) {
          issues.push(imageIssue);
        }
        return;
      }
      case "definition": {
        const linkIssue = validateLinkUrl(node.url, options, line, internalLinks);
        if (linkIssue) {
          issues.push(linkIssue);
        }
        return;
      }
      case "yaml":
        issues.push(
          issue(options, "Frontmatter is not supported; use metadata.json.", line),
        );
        return;
      default:
        return;
    }
  });

  const wordCount = countReadableWords(tree);

  if (options.published && wordCount === 0) {
    issues.push(issue(options, "Published articles must contain readable editorial content."));
  }

  return {
    tree,
    tableOfContents: toc.entries,
    readingTimeMinutes: calculateReadingTime(wordCount),
    wordCount,
    internalLinks,
    citationSourceIds,
    issues,
  };
}

function safeDecodeAnchor(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function resolveLearnInternalLink(
  href: string,
): { kind: "anchor"; anchor: string } | { kind: "path"; path: string; anchor?: string } {
  if (href.startsWith("#")) {
    return { kind: "anchor", anchor: safeDecodeAnchor(href.slice(1)) };
  }

  const parsed = new URL(href, "https://learn.invalid");
  return {
    kind: "path",
    path: parsed.pathname,
    anchor: parsed.hash ? safeDecodeAnchor(parsed.hash.slice(1)) : undefined,
  };
}
