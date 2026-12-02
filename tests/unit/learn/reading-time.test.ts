import { describe, expect, it } from "vitest";

import {
  LEARN_WORDS_PER_MINUTE,
  calculateReadingTime,
  countReadableWords,
  countWords,
} from "@/lib/learn/reading-time";
import { parseLearnMdx } from "@/lib/learn/mdx";

describe("Learn reading time", () => {
  it("uses 220 words per minute, rounds up, and never reports zero", () => {
    expect(LEARN_WORDS_PER_MINUTE).toBe(220);
    expect(calculateReadingTime(0)).toBe(1);
    expect(calculateReadingTime(1)).toBe(1);
    expect(calculateReadingTime(220)).toBe(1);
    expect(calculateReadingTime(221)).toBe(2);
    expect(calculateReadingTime(660)).toBe(3);
  });

  it("counts words without splitting on typographic apostrophes", () => {
    expect(countWords("  tokenized   assets  ")).toBe(2);
    expect(countWords("issuer's terms")).toBe(2);
    expect(countWords("")).toBe(0);
  });

  it("counts visible prose, headings, lists, tables, and editorial components", () => {
    const tree = parseLearnMdx(`## Heading words here

A short paragraph with five words.

- list item words
- another item

| Column one | Column two |
| --- | --- |
| table cell | more text |

<KeyTakeaways title="Key points">
Component body words.
</KeyTakeaways>

<Figure src="/learn/diagrams/example.webp" alt="Diagram alternative text" width="1200" height="800" caption="Figure caption words" />
`);

    expect(countReadableWords(tree)).toBe(30);
  });

  it("excludes code blocks, comments, image alternatives, and expressions", () => {
    const tree = parseLearnMdx(`Visible words.

\`\`\`ts
const hidden = "many words that should not count";
\`\`\`

{/* Hidden MDX comment words */}

![Image alternative text](/learn/diagrams/example.webp)

\`inline code words\`

{hiddenExpressionWords}
`);

    expect(countReadableWords(tree)).toBe(5);
  });
});
