"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * The Learn index is a long list. Returning to it from an article should show
 * the top of the page rather than the list position that was left behind, so
 * disable browser scroll restoration while this page owns the history entry
 * and reset the scroll position whenever the index becomes active.
 */
export function LearnIndexScrollReset() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useEffect(() => {
    if (pathname === "/learn") {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return null;
}
