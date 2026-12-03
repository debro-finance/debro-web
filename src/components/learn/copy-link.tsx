"use client";

import { useEffect, useRef, useState } from "react";

export function CopyArticleLink({ url }: { url: string }) {
  const [feedback, setFeedback] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFeedback(""), 2000);
    } catch {
      setFeedback("Unable to copy link. Copy the page URL manually.");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={copyLink}
        aria-label="Copy article link"
        className="inline-flex size-11 items-center justify-center rounded-full border border-line text-navy transition-colors hover:bg-hover focus-visible:outline-focus"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
        </svg>
      </button>
      <span
        role="status"
        aria-live="polite"
        className="absolute left-0 top-full z-10 mt-2 w-max max-w-[min(20rem,calc(100vw-2rem))] whitespace-normal rounded-panel bg-navy px-3 py-1.5 text-xs font-semibold text-white"
        hidden={!feedback}
      >
        {feedback}
      </span>
    </div>
  );
}
