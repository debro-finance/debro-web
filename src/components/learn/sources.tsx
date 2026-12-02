import type { LearnSource } from "@/lib/learn/schema";

function formatAccessDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function ArticleSources({ sources }: { sources: LearnSource[] }) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="article-sources" className="border-t border-line pt-8">
      <h2
        id="article-sources"
        className="text-xl font-semibold tracking-[-0.015em] text-ink"
      >
        Sources
      </h2>
      <ol className="mt-4 space-y-4 text-sm leading-relaxed text-muted-strong">
        {sources.map((source, index) => (
          <li key={source.id} id={`source-${source.id}`} className="scroll-mt-28">
            <span className="font-semibold text-ink">[{index + 1}]</span>{" "}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy underline-offset-4 hover:underline"
            >
              {source.title}
            </a>
            . <span className="text-muted">{source.publisher}</span>. Accessed{" "}
            {formatAccessDate(source.accessedAt)}.
          </li>
        ))}
      </ol>
    </section>
  );
}
