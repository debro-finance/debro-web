import Link from "next/link";
import Image from "next/image";

import type { LearnArticleSummary } from "@/lib/learn/articles";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function LearnArticleCard({
  article,
  featured = false,
}: {
  article: LearnArticleSummary;
  featured?: boolean;
}) {
  return (
    <article className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className={featured ? "grid gap-0 md:grid-cols-[1.1fr_1fr]" : ""}>
        <div className="relative aspect-[16/9] bg-surface-secondary">
          <Image
            src={article.coverImage.src}
            alt={article.coverImage.alt}
            fill
            sizes={featured ? "(min-width: 768px) 55vw, 100vw" : "(min-width: 768px) 33vw, 100vw"}
            className="object-cover"
          />
        </div>
        <div className={featured ? "p-6 sm:p-8" : "p-5"}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            {article.category}
          </p>
          <h3
            className={
              featured
                ? "mt-3 text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-3xl"
                : "mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
            }
          >
            <Link href={`/learn/${article.slug}`} className="hover:text-navy">
              {article.title}
            </Link>
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-strong">
            {article.description}
          </p>
          <p className="mt-4 text-xs text-muted">
            {article.type} · {article.level} · {article.readingTimeMinutes} min read ·{" "}
            <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
          </p>
        </div>
      </div>
    </article>
  );
}
