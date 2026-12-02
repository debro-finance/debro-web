// @vitest-environment jsdom

import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { evaluate } from "@mdx-js/mdx";
import * as jsxRuntime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { DifficultyIndicator } from "@/components/learn/article-meta";
import { CopyArticleLink } from "@/components/learn/copy-link";
import { LearnArticleCard } from "@/components/learn/article-card";
import { createLearnMdxComponents } from "@/components/learn/editorial";
import { ArticleTableOfContents } from "@/components/learn/table-of-contents";
import type { LearnArticleSummary } from "@/lib/learn/articles";
import type { LearnSource } from "@/lib/learn/schema";
import { getContextualNavLinksForExposure, NAV_LINKS } from "@/lib/site";
import type { TableOfContentsEntry } from "@/lib/learn/table-of-contents";

vi.mock("next/image", () => ({
  default: ({
    fill,
    preload,
    fetchPriority,
    alt = "",
    ...props
  }: ComponentProps<"img"> & {
    fill?: boolean;
    preload?: boolean;
    fetchPriority?: "high" | "low" | "auto";
  }) => {
    void fill;
    void preload;
    void fetchPriority;
    // eslint-disable-next-line @next/next/no-img-element -- Keep the Next Image mock simple in DOM tests.
    return <img {...props} alt={alt} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: ComponentProps<"a"> & { href: string; children?: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const article: LearnArticleSummary = {
  slug: "tokenized-assets-explained",
  title: "Tokenized assets explained: rights and market structure",
  description: "A focused explanation of product rights and market structure.",
  category: "Tokenized Assets",
  type: "Explainer",
  level: "Beginner",
  author: "DeBro Editorial",
  publishedAt: "2026-11-20",
  updatedAt: null,
  coverImage: {
    src: "/learn/covers/tokenized-assets-explained.webp",
    alt: "An abstract geometric illustration of market structure",
  },
  ogImage: "/learn/og/tokenized-assets-explained.png",
  relatedArticles: [],
  sources: [],
  readingTimeMinutes: 6,
};

const tocEntries: TableOfContentsEntry[] = [
  { id: "first-section", title: "First section", level: 2 },
  { id: "nested-section", title: "Nested section", level: 3 },
  { id: "second-section", title: "Second section", level: 2 },
];

const sources: LearnSource[] = [
  {
    id: "primary-source",
    title: "Primary source",
    publisher: "Publisher",
    url: "https://example.com/source",
    accessedAt: "2026-11-20",
  },
];

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Learn navigation", () => {
  it("conditionally exposes Learn in the rendered header and footer", () => {
    const { rerender } = render(<SiteHeader learnEnabled={false} />);
    expect(screen.queryByRole("link", { name: "Learn" })).toBeNull();

    rerender(<SiteHeader learnEnabled />);
    expect(screen.getAllByRole("link", { name: "Learn" })).toHaveLength(1);

    const footer = render(<SiteFooter learnEnabled={false} />);
    expect(screen.queryByRole("link", { name: "Editorial policy" })).toBeNull();
    footer.rerender(<SiteFooter learnEnabled />);
    expect(screen.getByRole("link", { name: "Editorial policy" }).getAttribute("href"))
      .toBe("/learn/editorial-policy");
  });

  it("contextualizes header and footer anchors on Learn routes only", () => {
    const home = getContextualNavLinksForExposure(false, true);
    const learn = getContextualNavLinksForExposure(true, true);
    expect(home.slice(0, NAV_LINKS.length).map((link) => link.href)).toEqual(
      NAV_LINKS.map((link) => link.href),
    );
    expect(learn.slice(0, NAV_LINKS.length).map((link) => link.href)).toEqual([
      "/#how-it-works",
      "/#why-debro",
      "/#security",
      "/#faq",
    ]);

    render(<SiteHeader learnEnabled onLearnRoute />);
    expect(screen.getByRole("link", { name: "How it works" }).getAttribute("href"))
      .toBe("/#how-it-works");
    expect(screen.getByRole("link", { name: "Learn" }).getAttribute("aria-current"))
      .toBe("page");

    cleanup();
    const { container } = render(<SiteFooter learnEnabled onLearnRoute />);
    const footerNav = within(container).getByRole("navigation", { name: "Footer" });
    expect(within(footerNav).getByRole("link", { name: "How it works" }).getAttribute("href"))
      .toBe("/#how-it-works");
    expect(within(footerNav).getByRole("link", { name: "Why DeBro" }).getAttribute("href"))
      .toBe("/#why-debro");
    expect(within(footerNav).getByRole("link", { name: "Security" }).getAttribute("href"))
      .toBe("/#security");
    expect(within(footerNav).getByRole("link", { name: "FAQ" }).getAttribute("href"))
      .toBe("/#faq");
    expect(within(footerNav).getByRole("link", { name: "Join the waitlist" }).getAttribute("href"))
      .toBe("/#waitlist");
    expect(within(footerNav).getAllByRole("link", { name: "Learn" })).toHaveLength(1);

    cleanup();
    const homeFooter = render(<SiteFooter learnEnabled={false} />);
    const homeNav = within(homeFooter.container).getByRole("navigation", { name: "Footer" });
    expect(within(homeNav).getByRole("link", { name: "How it works" }).getAttribute("href"))
      .toBe("#how-it-works");
    expect(within(homeNav).getByRole("link", { name: "Join the waitlist" }).getAttribute("href"))
      .toBe("#waitlist");
  });

  it("keeps the mobile Learn entry and contextual waitlist link", () => {
    render(
      <MobileMenu links={getContextualNavLinksForExposure(false, false)} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    expect(screen.queryByRole("link", { name: "Learn" })).toBeNull();
    cleanup();

    render(
      <MobileMenu
        links={getContextualNavLinksForExposure(true, true)}
        activeLearn
        waitlistHref="/#waitlist"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    expect(screen.getByRole("link", { name: "Learn" }).getAttribute("aria-current"))
      .toBe("page");
    expect(screen.getByRole("link", { name: "FAQ" }).getAttribute("href"))
      .toBe("/#faq");
    expect(screen.getByRole("link", { name: "Join the waitlist" }).getAttribute("href"))
      .toBe("/#waitlist");
  });
});

describe("Learn article components", () => {
  it.each([
    ["Beginner", 1],
    ["Intermediate", 2],
    ["Advanced", 3],
  ] as const)("%s emphasizes %i difficulty bars", (level, count) => {
    const { container } = render(<DifficultyIndicator level={level} />);
    const bars = container.querySelectorAll("rect");
    expect([...bars].filter((bar) => bar.classList.contains("fill-navy"))).toHaveLength(count);
    expect(screen.getByText(level)).toBeTruthy();
  });

  it("renders a featured summary as one clearly named keyboard link", () => {
    render(<LearnArticleCard article={article} featured />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toBe(`/learn/${article.slug}`);
    expect(links[0]?.getAttribute("aria-label")).toBe(`Read article: ${article.title}`);
    expect(links[0]?.className).toContain("focus-visible:outline");
    expect(screen.getByText("Read article")).toBeTruthy();
    expect(screen.getByText("Beginner")).toBeTruthy();
    expect(screen.queryByText(/November/)).toBeNull();
  });

  it("renders a secondary summary with one link and all essential metadata", () => {
    render(<LearnArticleCard article={article} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText(/Tokenized Assets/)).toBeTruthy();
    expect(screen.getByText(/Explainer/)).toBeTruthy();
    expect(screen.getByText("6 min read")).toBeTruthy();
    expect(screen.getByText(article.title)).toBeTruthy();
  });

  it("copies the canonical URL and announces success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CopyArticleLink url="https://debro.finance/learn/tokenized-assets-explained" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy article link" }));

    expect(writeText).toHaveBeenCalledWith(
      "https://debro.finance/learn/tokenized-assets-explained",
    );
    expect(await screen.findByText("Link copied")).toBeTruthy();
  });

  it("announces clipboard failure without claiming success", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    render(<CopyArticleLink url="https://debro.finance/learn/tokenized-assets-explained" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy article link" }));

    expect(
      await screen.findByText("Unable to copy link. Copy the page URL manually."),
    ).toBeTruthy();
    expect(screen.queryByText("Link copied")).toBeNull();
  });

  it("omits an empty TOC and uses a collapsed native mobile disclosure", () => {
    const { rerender } = render(<ArticleTableOfContents entries={[]} />);
    expect(screen.queryByText("On this page")).toBeNull();

    rerender(
      <>
        <h2 id="first-section">First section</h2>
        <h3 id="nested-section">Nested section</h3>
        <h2 id="second-section">Second section</h2>
        <ArticleTableOfContents entries={tocEntries} />
      </>,
    );
    const disclosure = document.querySelector("details");
    expect(disclosure?.open).toBe(false);
    const nestedLinks = screen.getAllByRole("link", { name: "Nested section" });
    expect(nestedLinks.at(-1)?.getAttribute("href"))
      .toBe("#nested-section");
    expect(nestedLinks.at(-1)?.parentElement?.className)
      .toContain("pl-4");
    fireEvent.click(disclosure?.querySelector("summary") as HTMLElement);
    expect(disclosure?.open).toBe(true);
  });

  it("tracks the current section while scrolling both down and up", () => {
    const tops = new Map([
      ["first-section", 100],
      ["nested-section", 400],
      ["second-section", 700],
    ]);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const top = tops.get(this.id) ?? 1000;
        return { top, bottom: top + 32, left: 0, right: 100, width: 100, height: 32, x: 0, y: top, toJSON: () => ({}) };
      },
    );
    const callbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(
      <>
        <h2 id="first-section">First section</h2>
        <h3 id="nested-section">Nested section</h3>
        <h2 id="second-section">Second section</h2>
        <ArticleTableOfContents entries={tocEntries} />
      </>,
    );
    const currentLink = () => document.querySelector('[aria-current="location"]');
    expect(currentLink()?.getAttribute("href")).toBe("#first-section");

    tops.set("first-section", -300);
    tops.set("nested-section", 80);
    tops.set("second-section", 500);
    act(() => {
      fireEvent.scroll(window);
      callbacks.shift()?.(0);
    });
    expect(currentLink()?.getAttribute("href")).toBe("#nested-section");

    tops.set("first-section", 50);
    tops.set("nested-section", 180);
    tops.set("second-section", 700);
    act(() => {
      fireEvent.scroll(window);
      callbacks.shift()?.(0);
    });
    expect(currentLink()?.getAttribute("href")).toBe("#first-section");
  });

  it("renders standard prose and editorial components accessibly", async () => {
    const source = `## Editorial content

Normal prose with **emphasis**, \`inline code\`, and a [source link](https://example.com).

<KeyTakeaways>
- One takeaway.
</KeyTakeaways>

<EditorialNote>
A short explanatory note.
</EditorialNote>

| Topic | Detail |
| --- | --- |
| Rights | Read the terms |

![A technical diagram](/learn/diagrams/technical-diagram.svg)

<Figure src="/learn/diagrams/technical-diagram.svg" alt="A technical diagram" width="720" height="420" caption="Diagram caption" />

---

<Citation source="primary-source" />
`;
    const { default: Content } = await evaluate(source, {
      ...jsxRuntime,
      remarkPlugins: [remarkGfm],
    });
    render(<Content components={createLearnMdxComponents(sources)} />);

    expect(screen.getByRole("complementary", { name: "Key takeaways" })).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "Editorial note" })).toBeTruthy();
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("figure")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "A technical diagram" })).toHaveLength(2);
    expect(screen.getByText("inline code")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Source 1: Primary source" }).getAttribute("href"))
      .toBe("#source-primary-source");
    expect(document.querySelector("hr")).toBeTruthy();
    const figureImage = within(screen.getByRole("figure")).getByRole("img", {
      name: "A technical diagram",
    });
    expect(figureImage.getAttribute("width")).toBe("720");
    expect(figureImage.getAttribute("height")).toBe("420");
  });
});
