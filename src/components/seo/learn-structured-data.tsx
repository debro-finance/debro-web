import { buildLearnArticleStructuredData, serializeStructuredData } from "@/lib/seo";
import type { LearnArticleSummary } from "@/lib/learn/articles";

export function LearnArticleStructuredData({ article }: { article: LearnArticleSummary }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: serializeStructuredData(buildLearnArticleStructuredData(article)),
      }}
    />
  );
}
