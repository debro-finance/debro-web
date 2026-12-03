import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LearnArticleCard } from "@/components/learn/article-card";
import { LearnShell } from "@/components/learn/learn-shell";
import { LearnWaitlistCta } from "@/components/learn/learn-cta";
import { LearnIndexScrollReset } from "@/components/learn/scroll-reset";
import { Container } from "@/components/ui/container";
import {
  getLatestPublishedArticle,
  getPublishedArticlesForListing,
} from "@/lib/learn/articles";
import { buildLearnIndexMetadata } from "@/lib/seo";
import { LEARN_TITLE, isLearnEnabled } from "@/lib/site";

export const dynamic = "force-static";

export const metadata: Metadata = isLearnEnabled()
  ? buildLearnIndexMetadata()
  : {
      title: LEARN_TITLE,
      robots: { index: false, follow: false },
    };

export default function LearnIndexPage() {
  if (!isLearnEnabled()) {
    notFound();
  }

  const latest = getLatestPublishedArticle();
  const articles = getPublishedArticlesForListing();

  return (
    <LearnShell>
      <LearnIndexScrollReset />
      <Container className="pt-12 pb-10 sm:pt-20 sm:pb-16">
        <header className="max-w-[600px]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-navy">
            DEBRO LEARN
          </p>
          <h1 className="mt-4 text-[36px] font-semibold leading-[1.08] tracking-[-0.035em] text-navy sm:text-[44px] lg:text-[56px]">
            Understand what you invest in.
          </h1>
          <p className="mt-5 text-base leading-[1.75] text-muted sm:text-lg">
            Explore tokenized assets, financial markets, and the fundamentals of investing.
          </p>
        </header>
      </Container>

      <Container className="pb-16 sm:pb-20">
        {latest ? (
          <section aria-labelledby="latest-article">
            <h2
              id="latest-article"
              className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted"
            >
              LATEST ARTICLE
            </h2>
            <div>
              <LearnArticleCard article={latest} featured />
            </div>
          </section>
        ) : (
          <p className="mt-12 rounded-panel border border-line bg-surface p-6 text-sm text-muted-strong">
            No articles have been published yet.
          </p>
        )}

        {articles.length > 0 ? (
          <section aria-labelledby="all-articles" className="mt-16 sm:mt-20">
            <h2
              id="all-articles"
              className="text-[28px] font-semibold tracking-[-0.025em] text-navy sm:text-[32px]"
            >
              Explore articles
            </h2>
            <div className="mt-2">
              {articles.map((article) => (
                <LearnArticleCard key={article.slug} article={article} />
              ))}
            </div>
          </section>
        ) : null}

        <LearnWaitlistCta />
      </Container>
    </LearnShell>
  );
}
