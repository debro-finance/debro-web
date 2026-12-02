import type { Root } from "mdast";
import { visit } from "unist-util-visit";

export const LEARN_WORDS_PER_MINUTE = 220;

export function countReadableWords(tree: Root): number {
  let words = 0;

  visit(tree, (node) => {
    switch (node.type) {
      case "text": {
        words += countWords(node.value);
        return;
      }
      case "inlineCode": {
        words += countWords(node.value);
        return;
      }
      case "mdxJsxFlowElement":
      case "mdxJsxTextElement": {
        for (const attribute of node.attributes) {
          if (
            attribute.type === "mdxJsxAttribute" &&
            (attribute.name === "title" || attribute.name === "caption") &&
            typeof attribute.value === "string"
          ) {
            words += countWords(attribute.value);
          }
        }
        return;
      }
      case "code":
      case "html":
      case "image":
      case "definition":
      case "mdxjsEsm":
      case "mdxFlowExpression":
      case "mdxTextExpression":
        return;
      default:
        return;
    }
  });

  return words;
}

export function countWords(value: string): number {
  const normalized = value.trim();
  if (normalized.length === 0) {
    return 0;
  }

  return normalized.split(/\s+/u).filter(Boolean).length;
}

export function calculateReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / LEARN_WORDS_PER_MINUTE));
}
