import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createLearnMdxComponents } from "@/components/learn/editorial";
import { LearnShell } from "@/components/learn/learn-shell";
import { ArticleSources } from "@/components/learn/sources";
import { ArticleTableOfContents } from "@/components/learn/table-of-contents";
import { LearnArticleStructuredData } from "@/components/seo/learn-structured-data";
import { Container } from "@/components/ui/container";
import {
  getPublishedArticleBySlug,
  getPublishedArticles,
} from "@/lib/learn/articles";
import { generatedArticleLoaders } from "@/lib/learn/generated-registry";
import { buildLearnArticleMetadata } from "@/lib/seo";
import { LEARN_PATH, isLearnEnabled } from "@/lib/site";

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
  if (!isLearnEnabled()) {
    return [];
  }

  return getPublishedArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isLearnEnabled()) {
    return {
      title: "Learn",
      robots: { index: false, follow: false },
    };
  }

  const { slug } = await params;
  const article = getPublishedArticleBySlug(slug);
  if (!article) {
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  }

  return buildLearnArticleMetadata(article);
}

export default async function LearnArticlePage({ params }: PageProps) {
  if (!isLearnEnabled()) {
    notFound();
  }

  const { slug } = await params;
  const article = getPublishedArticleBySlug(slug);
  if (!article) {
    notFound();
  }

  const loader = generatedArticleLoaders[slug as keyof typeof generatedArticleLoaders];
  if (!loader) {
    notFound();
  }

  const { default: Content } = await loader();
  const components = createLearnMdxComponents(article.sources);

  return (
    <LearnShell>
      <Container className="py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="underline-offset-4 hover:text-navy hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={LEARN_PATH}
                className="underline-offset-4 hover:text-navy hover:underline"
              >
                Learn
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-muted-strong">
              {article.title}
            </li>
          </ol>
        </nav>

        <header className="mt-8 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-navy">
            {article.category} · {article.type} · {article.level}
          </p>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-0.035em] text-navy sm:text-5xl">
            {article.title}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-strong sm:text-lg">
            {article.description}
          </p>
          <p className="mt-5 text-sm text-muted">
            {article.author} ·{" "}
            <time dateTime={article.publishedAt}>
              Published {formatDate(article.publishedAt)}
            </time>
            {article.updatedAt ? (
              <>
                {" "}
                · <time dateTime={article.updatedAt}>Updated {formatDate(article.updatedAt)}</time>
              </>
            ) : null}{" "}
            · {article.readingTimeMinutes} min read
          </p>
        </header>

        <div className="relative mt-8 aspect-[16/7] overflow-hidden rounded-panel border border-line bg-surface-secondary">
          <Image
            src={article.coverImage.src}
            alt={article.coverImage.alt}
            fill
            priority
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <article className="min-w-0">
            <div
              className="text-base leading-relaxed text-muted-strong [&_h2]:mt-10 [&_h3]:mt-8 [&_li]:mt-2 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-4 [&_pre]:mt-4 [&_pre]:overflow-x-auto [&_pre]:rounded-panel [&_pre]:bg-navy [&_pre]:p-4 [&_pre]:text-sm [&_pre]:text-white [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:marker:text-navy"
            >
              <Content components={components} />
            </div>
            <div className="mt-10">
              <ArticleSources sources={article.sources} />
            </div>
          </article>

          <aside className="lg:pt-2">
            <ArticleTableOfContents entries={article.tableOfContents} />
          </aside>
        </div>
      </Container>
      <LearnArticleStructuredData article={article} />
    </LearnShell>
  );
}
