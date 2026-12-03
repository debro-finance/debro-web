// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { LearnIndexScrollReset } from "@/components/learn/scroll-reset";

const pathname = vi.hoisted(() => ({ current: "/learn" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));

let scrollTo: ReturnType<typeof vi.fn>;

beforeEach(() => {
  pathname.current = "/learn";
  scrollTo = vi.fn();
  Object.defineProperty(window, "scrollTo", { configurable: true, value: scrollTo });
  window.history.scrollRestoration = "auto";
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Learn index scroll reset", () => {
  it("disables browser scroll restoration and returns to the top of the index", () => {
    render(<LearnIndexScrollReset />);

    expect(window.history.scrollRestoration).toBe("manual");
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("restores the previous scroll restoration setting when unmounted", () => {
    const { unmount } = render(<LearnIndexScrollReset />);
    expect(window.history.scrollRestoration).toBe("manual");

    unmount();

    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("resets to the top again when returning from an article", () => {
    const { rerender } = render(<LearnIndexScrollReset />);
    scrollTo.mockClear();
    pathname.current = "/learn/what-are-tokenized-stocks";

    rerender(<LearnIndexScrollReset />);
    expect(scrollTo).not.toHaveBeenCalled();

    pathname.current = "/learn";
    rerender(<LearnIndexScrollReset />);
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
