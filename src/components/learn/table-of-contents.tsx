import type { TableOfContentsEntry } from "@/lib/learn/table-of-contents";

export function ArticleTableOfContents({
  entries,
}: {
  entries: TableOfContentsEntry[];
}) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <nav aria-labelledby="article-toc-heading" className="rounded-panel border border-line bg-surface p-5">
      <h2
        id="article-toc-heading"
        className="text-xs font-semibold uppercase tracking-[0.16em] text-muted"
      >
        On this page
      </h2>
      <ol className="mt-3 space-y-2 text-sm">
        {entries.map((entry) => (
          <li key={entry.id} className={entry.level === 3 ? "pl-4" : undefined}>
            <a
              href={`#${entry.id}`}
              className="text-muted-strong underline-offset-4 hover:text-navy hover:underline"
            >
              {entry.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
