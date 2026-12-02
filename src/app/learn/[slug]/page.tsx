import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BrandIcon } from "@/components/brand/logo";
import { DifficultyIndicator } from "@/components/learn/article-meta";
import { CopyArticleLink } from "@/components/learn/copy-link";
import { createLearnMdxComponents } from "@/components/learn/editorial";
import { LearnShell } from "@/components/learn/learn-shell";
import { LearnWaitlistCta } from "@/components/learn/learn-cta";
import { ArticleSources } from "@/components/learn/sources";
import { ArticleTableOfContents } from "@/components/learn/table-of-contents";
import { LearnArticleStructuredData } from "@/components/seo/learn-structured-data";
import { Container } from "@/components/ui/container";
import {
  getPublishedArticleBySlug,
  getPublishedArticles,
  getRelatedArticles,
} from "@/lib/learn/articles";
import { generatedArticleLoaders } from "@/lib/learn/generated-registry";
import { buildLearnArticleMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import {
  LEARN_EDITORIAL_POLICY_PATH,
  LEARN_PATH,
  isLearnEnabled,
} from "@/lib/site";

export const dynamicParams = false;

type PageProps = {
  params: Promise<{ slug: string }>;
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function generateStaticParams() {
  if (!isLearnEnabled()) return [];
  return getPublishedArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isLearnEnabled()) {
    return { title: "Learn", robots: { index: false, follow: false } };
  }

  const { slug } = await params;
  const article = getPublishedArticleBySlug(slug);
  if (!article) {
    return { title: "Article not found", robots: { index: false, follow: false } };
  }
  return buildLearnArticleMetadata(article);
}

export default async function LearnArticlePage({ params }: PageProps) {
  if (!isLearnEnabled()) notFound();

  const { slug } = await params;
  const article = getPublishedArticleBySlug(slug);
  if (!article) notFound();

  const loader = generatedArticleLoaders[slug as keyof typeof generatedArticleLoaders];
  if (!loader) notFound();

  const { default: Content } = await loader();
  const components = createLearnMdxComponents(article.sources);
  const related = getRelatedArticles(slug);
  const canonicalUrl = `${getSiteUrl()}${LEARN_PATH}/${article.slug}`;

  return (
    <LearnShell>
      <Container className="pt-6 sm:pt-8">
        <nav aria-label="Breadcrumb" className="hidden text-xs text-muted sm:block">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-navy hover:underline">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={LEARN_PATH} className="hover:text-navy hover:underline">Learn</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-muted-strong">{article.title}</li>
          </ol>
        </nav>
        <Link
          href={LEARN_PATH}
          className="inline-flex items-center gap-2 text-sm font-medium text-navy sm:hidden"
        >
          <span aria-hidden="true">←</span>
          Back to Learn
        </Link>

        <header className="mx-auto mt-7 max-w-[984px] sm:mt-9">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            {article.category} <span aria-hidden="true">·</span> {article.type}
          </p>
          <h1 className="mt-4 max-w-[984px] text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] text-navy sm:text-[40px] lg:text-[48px]">
            {article.title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-[1.75] text-muted-strong sm:text-lg">
            {article.description}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-muted sm:text-[13px]">
              <BrandIcon className="size-8 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{article.author}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2">
                  <time dateTime={article.publishedAt}>Published {formatDate(article.publishedAt)}</time>
                  {article.updatedAt ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <time dateTime={article.updatedAt}>Updated {formatDate(article.updatedAt)}</time>
                    </>
                  ) : null}
                  <span aria-hidden="true">·</span>
                  <span>{article.readingTimeMinutes} min read</span>
                  <span aria-hidden="true">·</span>
                  <DifficultyIndicator level={article.level} />
                </p>
              </div>
            </div>
            <CopyArticleLink url={canonicalUrl} />
          </div>
        </header>

        <div className="relative mx-auto mt-8 aspect-[2.4/1] overflow-hidden rounded-editorial bg-surface-secondary sm:mt-10 sm:aspect-[2.8/1]">
          <Image
            src={article.coverImage.src}
            alt={article.coverImage.alt}
            fill
            priority
            sizes="(min-width: 1024px) 1152px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="mx-auto mt-10 grid max-w-[984px] items-start gap-8 lg:grid-cols-[208px_minmax(0,720px)] lg:gap-12">
          <aside className="min-w-0">
            <ArticleTableOfContents entries={article.tableOfContents} />
          </aside>
          <article className="min-w-0">
            <div className="text-[16px] leading-[1.75] text-muted-strong sm:text-[17px] [&_h2]:mt-12 [&_h2]:scroll-mt-28 [&_h2]:text-[24px] [&_h2]:font-semibold [&_h2]:tracking-[-0.02em] [&_h2]:text-navy sm:[&_h2]:text-[26px] lg:[&_h2]:text-[28px] [&_h3]:mt-9 [&_h3]:scroll-mt-28 [&_h3]:text-[20px] [&_h3]:font-semibold [&_h3]:tracking-[-0.015em] [&_h3]:text-ink sm:[&_h3]:text-[22px] [&_li]:mt-2 [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-5 [&_pre]:mt-5 [&_pre]:overflow-x-auto [&_pre]:rounded-panel [&_pre]:bg-navy [&_pre]:p-4 [&_pre]:text-sm [&_pre]:text-white [&_ul]:mt-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:marker:text-navy">
              <Content components={components} />
            </div>

            <div className="mt-10">
              <ArticleSources sources={article.sources} />
            </div>

            <aside className="mt-10 border-l-2 border-navy pl-5 text-sm leading-relaxed text-muted-strong">
              <p className="font-semibold text-ink">Educational disclaimer</p>
              <p className="mt-2">
                This article is educational and is not investment advice or an offer to buy or sell a financial instrument.
              </p>
            </aside>

            <p className="mt-8 text-sm">
              <Link href={LEARN_EDITORIAL_POLICY_PATH} className="font-medium text-navy underline-offset-4 hover:underline">
                Read our editorial policy
              </Link>
            </p>

            <LearnWaitlistCta inReadingColumn />
          </article>
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="related-articles" className="mx-auto mt-16 max-w-[984px] border-t border-line pt-10 sm:mt-20">
            <h2 id="related-articles" className="text-[28px] font-semibold tracking-[-0.025em] text-navy">
              Continue learning
            </h2>
            <div className="mt-2">
              {related.map((item) => (
                <article key={item.slug} className="grid grid-cols-[minmax(0,1fr)_40px] items-center border-t border-line py-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy">{item.category}</p>
                    <h3 className="mt-2 text-[20px] font-semibold text-ink sm:text-[22px]">
                      <Link href={`${LEARN_PATH}/${item.slug}`} className="hover:text-navy">{item.title}</Link>
                    </h3>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[12px] text-muted sm:text-[13px]">
                      <DifficultyIndicator level={item.level} />
                      <span aria-hidden="true">·</span>
                      <span>{item.readingTimeMinutes} min read</span>
                    </p>
                  </div>
                  <Link href={`${LEARN_PATH}/${item.slug}`} aria-label={`Read ${item.title}`} className="inline-flex size-10 items-center justify-center rounded-full text-navy hover:bg-hover">
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </Container>
      <LearnArticleStructuredData article={article} />
    </LearnShell>
  );
}
