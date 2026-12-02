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
      <article className="grid items-center gap-6 md:grid-cols-[55fr_45fr] md:gap-10 lg:gap-12">
        <Link
          href={`/learn/${article.slug}`}
          aria-label={`Read ${article.title}`}
          className="block overflow-hidden rounded-editorial"
        >
          <div className="relative aspect-[3/2] bg-surface-secondary">
            <Image
              src={article.coverImage.src}
              alt={article.coverImage.alt}
              fill
              sizes="(min-width: 768px) 55vw, 100vw"
              className="object-cover"
            />
          </div>
        </Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            {article.category} <span aria-hidden="true">·</span> {article.type}
          </p>
          <h3 className="mt-3 text-[26px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[28px] lg:text-[32px]">
            <Link href={`/learn/${article.slug}`} className="hover:text-navy">
              {article.title}
            </Link>
          </h3>
          <p className="mt-4 max-w-xl text-base leading-[1.75] text-muted-strong">
            {article.description}
          </p>
          <p className="mt-5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted sm:text-[13px]">
            <DifficultyIndicator level={article.level} />
            <span aria-hidden="true">·</span>
            <span>{article.readingTimeMinutes} min read</span>
          </p>
          <Link
            href={`/learn/${article.slug}`}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy underline-offset-4 hover:underline"
          >
            Read article
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="grid grid-cols-[minmax(0,1fr)_80px] items-center gap-4 border-t border-line py-5 sm:grid-cols-[27fr_73fr] sm:gap-6 sm:py-7 md:grid-cols-[27fr_68fr_40px] lg:gap-8">
      <div className="order-2 relative aspect-square overflow-hidden rounded-panel bg-surface-secondary sm:order-1 sm:aspect-[3/2]">
        <Link
          href={`/learn/${article.slug}`}
          aria-label={`Read ${article.title}`}
          className="absolute inset-0"
        >
          <Image
            src={article.coverImage.src}
            alt=""
            fill
            sizes="(min-width: 640px) 27vw, 80px"
            className="object-cover"
          />
        </Link>
      </div>
      <div className="order-1 min-w-0 sm:order-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy sm:text-xs">
          {article.category} <span aria-hidden="true">·</span> {article.type}
        </p>
        <h3 className="mt-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[22px]">
          <Link href={`/learn/${article.slug}`} className="hover:text-navy">
            {article.title}
          </Link>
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
      <Link
        href={`/learn/${article.slug}`}
        aria-label={`Read ${article.title}`}
        className="hidden size-10 items-center justify-center rounded-full text-navy transition-colors hover:bg-hover md:inline-flex"
      >
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
