import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LearnArticleCard } from "@/components/learn/article-card";
import { LearnShell } from "@/components/learn/learn-shell";
import { Container } from "@/components/ui/container";
import {
  getLatestPublishedArticle,
  getPublishedArticlesForListing,
} from "@/lib/learn/articles";
import { buildLearnIndexMetadata } from "@/lib/seo";
import { LEARN_EDITORIAL_POLICY_PATH, LEARN_TITLE, isLearnEnabled } from "@/lib/site";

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
      <Container className="py-12 sm:py-16">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-navy">
            DeBro Learn
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-0.035em] text-navy sm:text-5xl">
            Clear education for tokenized markets.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-strong sm:text-lg">
            Objective explainers and guides about tokenized assets, investing, financial
            markets, and blockchain infrastructure. Educational content only.
          </p>
        </header>

        {latest ? (
          <section aria-labelledby="latest-article" className="mt-12">
            <h2
              id="latest-article"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-muted"
            >
              Latest article
            </h2>
            <div className="mt-4">
              <LearnArticleCard article={latest} featured />
            </div>
          </section>
        ) : (
          <p className="mt-12 rounded-panel border border-line bg-surface p-6 text-sm text-muted-strong">
            No articles have been published yet.
          </p>
        )}

        {articles.length > 0 ? (
          <section aria-labelledby="all-articles" className="mt-12">
            <h2
              id="all-articles"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-muted"
            >
              More articles
            </h2>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {articles.map((article) => (
                <LearnArticleCard key={article.slug} article={article} />
              ))}
            </div>
          </section>
        ) : null}

        <p className="mt-12 text-sm text-muted">
          Read our{" "}
          <Link
            href={LEARN_EDITORIAL_POLICY_PATH}
            className="font-medium text-navy underline-offset-4 hover:underline"
          >
            editorial policy
          </Link>
          .
        </p>
      </Container>
    </LearnShell>
  );
}
