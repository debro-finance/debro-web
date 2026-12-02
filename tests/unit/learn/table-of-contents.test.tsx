import { describe, expect, it } from "vitest";
import { evaluate } from "@mdx-js/mdx";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { parseLearnMdx } from "@/lib/learn/mdx";
import {
  extractTableOfContents,
  getRenderedHeading,
  parseHeadingText,
  reactNodeToText,
  slugifyHeadingText,
} from "@/lib/learn/table-of-contents";

describe("Learn table of contents", () => {
  it("slugifies heading text deterministically", () => {
    expect(slugifyHeadingText("What is a tokenized asset?")).toBe(
      "what-is-a-tokenized-asset",
    );
    expect(slugifyHeadingText("Risk & return")).toBe("risk-and-return");
    expect(slugifyHeadingText("  Multiple   spaces  ")).toBe("multiple-spaces");
    expect(slugifyHeadingText("Café résumé")).toBe("cafe-resume");
    expect(slugifyHeadingText("!!!")).toBe("");
  });

  it("derives the same stable identifier for validation and rendering", () => {
    expect(parseHeadingText("Why structure matters")).toEqual({
      title: "Why structure matters",
      id: "why-structure-matters",
    });
    expect(getRenderedHeading("Why structure matters")).toEqual({
      id: "why-structure-matters",
      title: "Why structure matters",
    });
  });

  it("extracts H2 and H3 headings with matching anchors", () => {
    const tree = parseLearnMdx(`## First section

Text.

### Nested section

More text.

## Second section
`);

    const result = extractTableOfContents(tree);

    expect(result.issues).toEqual([]);
    expect(result.entries).toEqual([
      { id: "first-section", title: "First section", level: 2 },
      { id: "nested-section", title: "Nested section", level: 3 },
      { id: "second-section", title: "Second section", level: 2 },
    ]);
  });

  it("rejects H1, H4+, duplicate anchors, and an H3 before the first H2", () => {
    const tree = parseLearnMdx(`### Early nested heading

# Page title

#### Too deep

## Repeated

## Repeated
`);

    const result = extractTableOfContents(tree);

    expect(result.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("cannot appear before"),
        expect.stringContaining("must not include an H1"),
        expect.stringContaining("only use H2 and H3"),
        expect.stringContaining("Duplicate heading anchor"),
      ]),
    );
  });

  it("rejects headings without usable text or anchors", () => {
    const tree = parseLearnMdx(`##

## !!!
`);

    const result = extractTableOfContents(tree);

    expect(result.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("visible text"),
        expect.stringContaining("does not produce a usable anchor"),
      ]),
    );
  });

  it("matches AST TOC entries to headings in compiled rendered HTML", async () => {
    const source = `## Plain &amp; *emphasis* and **strong**

Text.

### \`Code\` [link](https://example.com)   with   repeated  whitespace

More.
`;
    const tree = parseLearnMdx(source);
    const toc = extractTableOfContents(tree);
    const { default: Content } = await evaluate(source, {
      ...jsxRuntime,
      remarkPlugins: [],
    });
    const html = renderToStaticMarkup(
      // The heading component mirrors production and computes the ID from rendered children.
      <Content
        components={{
          h2: ({ children }) => {
            const heading = getRenderedHeading(reactNodeToText(children));
            return <h2 id={heading.id}>{children}</h2>;
          },
          h3: ({ children }) => {
            const heading = getRenderedHeading(reactNodeToText(children));
            return <h3 id={heading.id}>{children}</h3>;
          },
        }}
      />,
    );

    expect(toc.issues).toEqual([]);
    for (const entry of toc.entries) {
      expect(html).toContain(`id="${entry.id}"`);
    }
  });
});
