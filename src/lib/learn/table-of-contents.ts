import type { ReactNode } from "react";
import type { Heading, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";

export type TableOfContentsEntry = {
  id: string;
  title: string;
  level: 2 | 3;
};

export type ExtractedHeading = TableOfContentsEntry & {
  line?: number;
};

export type HeadingIssue = {
  line?: number;
  message: string;
};

export type TableOfContentsResult = {
  entries: TableOfContentsEntry[];
  headings: ExtractedHeading[];
  issues: HeadingIssue[];
};

export function slugifyHeadingText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseHeadingText(value: string): {
  title: string;
  id?: string;
} {
  const title = value.replace(/\s+/g, " ").trim();
  return {
    title,
    id: slugifyHeadingText(title) || undefined,
  };
}

export function extractTableOfContents(tree: Root): TableOfContentsResult {
  const entries: TableOfContentsEntry[] = [];
  const headings: ExtractedHeading[] = [];
  const issues: HeadingIssue[] = [];
  const usedIds = new Map<string, number>();
  let hasSecondLevelHeading = false;

  visit(tree, "heading", (node: Heading) => {
    const line = node.position?.start.line;
    const rawText = toString(node).trim();
    const parsed = parseHeadingText(rawText);

    if (node.depth === 1) {
      issues.push({
        line,
        message: "Article content must not include an H1; the page template owns the title.",
      });
      return;
    }

    if (node.depth > 3) {
      issues.push({
        line,
        message: "Article content may only use H2 and H3 headings.",
      });
      return;
    }

    if (!parsed.title) {
      issues.push({ line, message: "Headings must contain visible text." });
      return;
    }

    if (!parsed.id) {
      issues.push({
        line,
        message: `Heading "${parsed.title}" does not produce a usable anchor.`,
      });
      return;
    }

    if (node.depth === 2) {
      hasSecondLevelHeading = true;
    } else if (!hasSecondLevelHeading) {
      issues.push({
        line,
        message: "An H3 heading cannot appear before the article's first H2 heading.",
      });
    }

    if (usedIds.has(parsed.id)) {
      issues.push({
        line,
        message: `Duplicate heading anchor "${parsed.id}" (first used on line ${usedIds.get(parsed.id)}).`,
      });
      return;
    }

    usedIds.set(parsed.id, line ?? 0);
    const entry: TableOfContentsEntry = {
      id: parsed.id,
      title: parsed.title,
      level: node.depth === 2 ? 2 : 3,
    };
    entries.push(entry);
    headings.push({ ...entry, line });
  });

  return { entries, headings, issues };
}

export function reactNodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }

  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(reactNodeToText).join("");
  }

  if (typeof node === "object" && "props" in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return reactNodeToText(props?.children);
  }

  return "";
}

export function getRenderedHeading(value: string): { id: string; title: string } {
  const parsed = parseHeadingText(value);
  return {
    id: parsed.id ?? "",
    title: parsed.title,
  };
}
