import { getPublishedArticles } from "@/lib/learn/articles";
import { buildRssResponse } from "@/lib/learn/rss";

export const dynamic = "force-static";

export function GET() {
  return buildRssResponse(getPublishedArticles());
}
