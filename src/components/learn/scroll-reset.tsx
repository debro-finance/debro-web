"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const LEARN_PREFIX = "/learn";

function resetScroll() {
  window.scrollTo(0, 0);
}

/**
 * Learn pages are long, so browsers and the router may restore a previous
 * scroll offset when navigating between them (for example opening an article
 * from the bottom of the index). Keep browser restoration disabled while the
 * user stays inside Learn and start every Learn route at the top. In-page
 * anchor links do not change the pathname, so the table of contents keeps
 * working.
 */
export function LearnScrollReset() {
  const pathname = usePathname();

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);

    return () => {
      window.cancelAnimationFrame(frame);
      // Navigating between Learn routes keeps restoration disabled so the
      // browser does not jump back to an old offset. Leaving Learn restores
      // the default behavior for the rest of the site.
      if (!window.location.pathname.startsWith(LEARN_PREFIX)) {
        window.history.scrollRestoration = previous;
      }
    };
  }, [pathname]);

  return null;
}
