// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { LearnScrollReset } from "@/components/learn/scroll-reset";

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

describe("Learn scroll reset", () => {
  it("disables browser scroll restoration while Learn is mounted", () => {
    render(<LearnScrollReset />);

    expect(window.history.scrollRestoration).toBe("manual");
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("restores the previous scroll restoration setting when leaving Learn", () => {
    const { unmount } = render(<LearnScrollReset />);
    expect(window.history.scrollRestoration).toBe("manual");

    unmount();

    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("starts an article at the top when it is opened from the index", () => {
    const { rerender } = render(<LearnScrollReset />);
    scrollTo.mockClear();

    pathname.current = "/learn/do-tokenized-stocks-pay-dividends";
    rerender(<LearnScrollReset />);

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("returns to the top of the index when coming back from an article", () => {
    pathname.current = "/learn/what-are-tokenized-stocks";
    const { rerender } = render(<LearnScrollReset />);
    scrollTo.mockClear();

    pathname.current = "/learn";
    rerender(<LearnScrollReset />);

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
