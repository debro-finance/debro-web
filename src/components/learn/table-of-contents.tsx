"use client";

import { useEffect, useState } from "react";

import type { TableOfContentsEntry } from "@/lib/learn/table-of-contents";

function TocLinks({
  entries,
  activeId,
}: {
  entries: TableOfContentsEntry[];
  activeId: string;
}) {
  return (
    <ol className="mt-4 space-y-2 text-sm">
      {entries.map((entry) => (
        <li key={entry.id} className={entry.level === 3 ? "pl-4" : undefined}>
          <a
            href={`#${entry.id}`}
            aria-current={activeId === entry.id ? "location" : undefined}
            className={
              activeId === entry.id
                ? "block border-l-2 border-navy pl-3 font-medium text-navy"
                : "block border-l-2 border-transparent pl-3 text-muted-strong underline-offset-4 hover:text-navy hover:underline"
            }
          >
            {entry.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ArticleTableOfContents({
  entries,
}: {
  entries: TableOfContentsEntry[];
}) {
  const [activeId, setActiveId] = useState(entries[0]?.id ?? "");

  useEffect(() => {
    if (entries.length === 0) return;

    const headings = entries
      .map((entry) => document.getElementById(entry.id))
      .filter((heading): heading is HTMLElement => Boolean(heading));
    let frame = 0;

    function updateActiveHeading() {
      frame = 0;
      const stickyOffset = 112;
      let active = headings[0];

      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > stickyOffset) break;
        active = heading;
      }

      if (active) setActiveId(active.id);
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateActiveHeading);
    }

    updateActiveHeading();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [entries]);

  if (entries.length === 0) return null;

  return (
    <>
      <nav aria-labelledby="article-toc-desktop" className="hidden h-full lg:block">
        <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain pb-2">
          <h2
            id="article-toc-desktop"
            className="text-xs font-semibold uppercase tracking-[0.16em] text-muted"
          >
            On this page
          </h2>
          <TocLinks entries={entries} activeId={activeId} />
        </div>
      </nav>
      <details className="mb-8 rounded-input border border-line bg-surface px-4 py-3 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-navy">
          <span>On this page</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </summary>
        <TocLinks entries={entries} activeId={activeId} />
      </details>
    </>
  );
}
