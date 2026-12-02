import Link from "next/link";
import Image from "next/image";

import { DifficultyIndicator } from "@/components/learn/article-meta";
import type { LearnArticleSummary } from "@/lib/learn/articles";

export function LearnArticleCard({
  article,
  featured = false,
}: {
  article: LearnArticleSummary;
  featured?: boolean;
}) {
  if (featured) {
    return (
      <article>
        <Link
          href={`/learn/${article.slug}`}
          aria-label={`Read article: ${article.title}`}
          className="group grid items-center gap-6 rounded-sm focus-visible:outline-focus focus-visible:outline-2 focus-visible:outline-offset-4 md:grid-cols-[55fr_45fr] md:gap-10 lg:gap-12"
        >
          <div className="relative aspect-[3/2] overflow-hidden rounded-editorial bg-surface-secondary">
            <Image
              src={article.coverImage.src}
              alt=""
              fill
              sizes="(min-width: 768px) 55vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
              {article.category} <span aria-hidden="true">·</span> {article.type}
            </p>
            <h3 className="mt-3 text-[26px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink group-hover:text-navy sm:text-[28px] lg:text-[32px]">
              {article.title}
            </h3>
            <p className="mt-4 max-w-xl text-base leading-[1.75] text-muted-strong">
              {article.description}
            </p>
            <p className="mt-5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted sm:text-[13px]">
              <DifficultyIndicator level={article.level} />
              <span aria-hidden="true">·</span>
              <span>{article.readingTimeMinutes} min read</span>
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy">
              Read article
              <span aria-hidden="true">→</span>
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="border-t border-line py-5 sm:py-7">
      <Link
        href={`/learn/${article.slug}`}
        aria-label={`Read article: ${article.title}`}
        className="group grid grid-cols-[minmax(0,1fr)_80px] items-center gap-4 rounded-sm focus-visible:outline-focus focus-visible:outline-2 focus-visible:outline-offset-4 sm:grid-cols-[27fr_73fr] sm:gap-6 md:grid-cols-[27fr_68fr_40px] lg:gap-8"
      >
        <div className="order-2 relative aspect-square overflow-hidden rounded-panel bg-surface-secondary sm:order-1 sm:aspect-[3/2]">
          <Image
            src={article.coverImage.src}
            alt=""
            fill
            sizes="(min-width: 640px) 27vw, 80px"
            className="object-cover"
          />
        </div>
        <div className="order-1 min-w-0 sm:order-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy sm:text-xs">
            {article.category} <span aria-hidden="true">·</span> {article.type}
          </p>
          <h3 className="mt-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-navy sm:text-[22px]">
            {article.title}
          </h3>
          <p className="mt-2 hidden text-sm leading-relaxed text-muted-strong sm:line-clamp-2 md:block">
            {article.description}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[12px] text-muted sm:text-[13px]">
            <DifficultyIndicator level={article.level} />
            <span aria-hidden="true">·</span>
            <span>{article.readingTimeMinutes} min read</span>
          </p>
        </div>
        <span aria-hidden="true" className="hidden size-10 items-center justify-center rounded-full text-navy transition-colors group-hover:bg-hover md:order-3 md:inline-flex">
          →
        </span>
      </Link>
    </article>
  );
}
