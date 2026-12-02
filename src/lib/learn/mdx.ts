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
  type LearnIssue,
  type LearnSource,
} from "./schema";
import { validateLearnAssetReference } from "./assets";
import { getSiteUrl } from "../site";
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
  Figure: new Set(["src", "alt", "caption", "width", "height"]),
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
  imageSources: string[];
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

function hasControlOrBackslash(value: string): boolean {
  return /[\u0000-\u001f\u007f\\]/.test(value);
}

function hasMalformedPercentEncoding(value: string): boolean {
  try {
    decodeURIComponent(value);
    return /%(?![0-9a-fA-F]{2})/.test(value);
  } catch {
    return true;
  }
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

  if (value !== href || hasControlOrBackslash(value)) {
    return issue(
      options,
      "Links must not contain backslashes, control characters, or surrounding whitespace.",
      line,
      "href",
    );
  }

  if (hasMalformedPercentEncoding(value)) {
    return issue(options, "Link destination contains malformed percent encoding.", line, "href");
  }

  if (value.startsWith("//")) {
    return issue(options, "Protocol-relative URLs are not allowed.", line, "href");
  }

  if (value.startsWith("#")) {
    let anchor: string;
    try {
      anchor = decodeURIComponent(value.slice(1));
    } catch {
      return issue(options, "Invalid link URL fragment.", line, "href");
    }
    if (!anchor || /[\u0000-\u001f\u007f]/.test(anchor)) {
      return issue(options, "Invalid link URL fragment.", line, "href");
    }
    internalLinks.push({ href: value, line });
    return undefined;
  }

  if (value.startsWith("/")) {
    let rawDecodedPath: string;
    try {
      rawDecodedPath = decodeURIComponent(value.split(/[?#]/, 1)[0] ?? value);
    } catch {
      return issue(options, "Invalid link URL path.", line, "href");
    }
    if (rawDecodedPath.split("/").filter(Boolean).some((segment) => segment === "." || segment === "..")) {
      return issue(options, "Internal paths must not contain dot segments.", line, "href");
    }
    let parsed: URL;
    try {
      parsed = new URL(value, getSiteUrl());
    } catch {
      return issue(options, `Invalid link URL "${value}".`, line, "href");
    }
    if (parsed.origin !== new URL(getSiteUrl()).origin) {
      return issue(options, "Protocol-relative URLs are not allowed.", line, "href");
    }
    const decodedPath = decodeURIComponent(parsed.pathname);
    if (decodedPath !== parsed.pathname || decodedPath.includes("\\")) {
      if (/%(?:0|1)/i.test(value)) {
        return issue(options, "Internal paths must not contain control characters.", line, "href");
      }
    }
    const segments = decodedPath.split("/").filter(Boolean);
    if (segments.includes(".") || segments.includes("..")) {
      return issue(options, "Internal paths must not contain dot segments.", line, "href");
    }
    internalLinks.push({
      href: `${parsed.pathname}${parsed.search}${parsed.hash}`,
      line,
    });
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

    if (["https:", "http:"].includes(url.protocol)) {
      if (!url.hostname || url.username || url.password) {
        return issue(options, `Invalid link URL "${value}".`, line, "href");
      }
      if (url.origin === new URL(getSiteUrl()).origin) {
        internalLinks.push({
          href: `${url.pathname}${url.search}${url.hash}`,
          line,
        });
        return undefined;
      }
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
): LearnIssue[] {
  return validateLearnAssetReference(src, alt, {
    article: options.articleSlug,
    file: options.file,
    field: "src",
    line,
    publicRoot: options.publicRoot,
    published: options.published,
    allowedKinds: ["diagram", "cover"],
    requireAlt: true,
  });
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
  imageSources: string[],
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
  const duplicateProperties = new Set<string>();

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

    if (values.has(jsxAttribute.name)) {
      duplicateProperties.add(jsxAttribute.name);
    }
    values.set(jsxAttribute.name, jsxAttribute.value);
  }

  for (const propertyName of duplicateProperties) {
    issues.push(
      issue(
        options,
        `Duplicate JSX property "${propertyName}" is not allowed on <${name}>.`,
        line,
        "component",
      ),
    );
  }

  if (name === "Figure") {
    const rawSrc = values.get("src");
    const rawAlt = values.get("alt");
    const rawWidth = values.get("width");
    const rawHeight = values.get("height");
    if (!rawSrc || rawSrc.trim() === "") {
      issues.push(issue(options, "Figure requires a static src property.", line, "Figure.src"));
    }
    if (!rawAlt || rawAlt.trim() === "") {
      issues.push(issue(options, "Figure requires a static alt property.", line, "Figure.alt"));
    }
    for (const [dimension, value] of [
      ["width", rawWidth],
      ["height", rawHeight],
    ] as const) {
      if (!value || !/^[1-9]\d{0,3}$/.test(value)) {
        issues.push(
          issue(
            options,
            `Figure requires a positive integer ${dimension} between 1 and 9999.`,
            line,
            `Figure.${dimension}`,
          ),
        );
      }
    }
    if (rawSrc && rawAlt) {
      imageSources.push(rawSrc);
      issues.push(
        ...validateLearnAssetReference(rawSrc, rawAlt, {
          article: options.articleSlug,
          file: options.file,
          field: "Figure.src",
          line,
          publicRoot: options.publicRoot,
          published: options.published,
          allowedKinds: ["diagram", "cover"],
          requireAlt: true,
        }),
      );
    } else if (rawSrc) {
      issues.push(
        ...validateLearnAssetReference(rawSrc, rawAlt, {
          article: options.articleSlug,
          file: options.file,
          field: "Figure.src",
          line,
          publicRoot: options.publicRoot,
          published: options.published,
          allowedKinds: ["diagram", "cover"],
          requireAlt: true,
        }),
      );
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
  const imageSources: string[] = [];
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
      imageSources,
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
        issues.push(...validateComponent(node, options, citationSourceIds, imageSources));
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
        imageSources.push(node.url);
        issues.push(...validateImage(node.url, node.alt, options, line));
        return;
      }
      case "imageReference":
        issues.push(
          issue(
            options,
            "Reference-style images are not supported. Use an inline Markdown image.",
            line,
            "image",
          ),
        );
        return;
      case "linkReference":
        issues.push(
          issue(
            options,
            "Reference-style links are not supported. Use an inline Markdown link.",
            line,
            "href",
          ),
        );
        return;
      case "definition": {
        issues.push(
          issue(
            options,
            "Reference definitions are not supported. Use inline link and image syntax.",
            line,
            "definition",
          ),
        );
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
    imageSources,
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
    const anchor = safeDecodeAnchor(href.slice(1));
    return { kind: "anchor", anchor };
  }

  const parsed = new URL(href, getSiteUrl());
  return {
    kind: "path",
    path: parsed.pathname,
    anchor: parsed.hash ? safeDecodeAnchor(parsed.hash.slice(1)) : undefined,
  };
}
