export const SITE_NAME = "DeBro";

export const SITE_TITLE =
  "DeBro — A simpler way to invest in tokenized assets";

export const SITE_DESCRIPTION =
  "Discover tokenized stocks, ETFs, and investment opportunities from around the world. DeBro brings investing, portfolio management, and greater freedom over your assets together in one intuitive platform.";

export const SITE_LOCALE = "en";

export const LEARN_TITLE = "Learn";

export const LEARN_DESCRIPTION =
  "Clear, objective education about tokenized assets, investing, financial markets, and blockchain infrastructure.";

export const LEARN_PATH = "/learn";
export const LEARN_EDITORIAL_POLICY_PATH = "/learn/editorial-policy";
export const LEARN_RSS_PATH = "/learn/rss.xml";

const FALLBACK_SITE_URL = "https://debro.finance";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || FALLBACK_SITE_URL).replace(/\/+$/, "");
}

/**
 * Indexing stays off by default. It only turns on for a Vercel Production
 * deployment when the owner has explicitly set SITE_INDEXABLE=true.
 */
export function isIndexable(): boolean {
  return (
    process.env.SITE_INDEXABLE === "true" &&
    process.env.VERCEL_ENV === "production"
  );
}

/**
 * Waitlist writes are opt-in. Local development may use a configured database,
 * but Vercel Preview and Production require WAITLIST_ENABLED=true explicitly.
 */
export function isWaitlistEnabled(): boolean {
  if (process.env.WAITLIST_ENABLED === "false") {
    return false;
  }

  if (process.env.WAITLIST_ENABLED === "true") {
    return true;
  }

  return (
    process.env.NODE_ENV === "development" &&
    Boolean(process.env.DATABASE_URL)
  );
}

/**
 * Attribution collection is owner-gated and disabled by default. Existing
 * waitlist behavior must keep working even when attribution is disabled.
 */
export function isWaitlistAttributionEnabled(): boolean {
  return process.env.WAITLIST_ATTRIBUTION_ENABLED === "true";
}

export const WAITLIST_HREF = "#waitlist";

/**
 * Learn release readiness is intentionally centralized and off for Phase 1.
 * The owner flips this only after the Design & UX phase and initial editorial
 * content have been reviewed. It is never controlled by a preview URL.
 */
export const LEARN_RELEASE_READY = false;

/**
 * Local visual development may opt in with a development-only flag. This can
 * never enable Learn in a production build, including Vercel Preview.
 */
export function isLearnEnabled(): boolean {
  if (LEARN_RELEASE_READY) {
    return true;
  }

  return (
    process.env.NODE_ENV === "development" &&
    process.env.LEARN_DEV_PREVIEW === "true"
  );
}

export const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#why-debro", label: "Why DeBro" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
] as const;

export type NavLink = { href: string; label: string };

export function getPrimaryNavLinks(): readonly NavLink[] {
  return getPrimaryNavLinksForExposure(isLearnEnabled());
}

export function getPrimaryNavLinksForExposure(learnEnabled: boolean): readonly NavLink[] {
  if (!learnEnabled) {
    return NAV_LINKS;
  }

  return [
    ...NAV_LINKS,
    { href: LEARN_PATH, label: "Learn" },
  ];
}

export function getContextualNavLinks(onLearnRoute: boolean): readonly NavLink[] {
  return getContextualNavLinksForExposure(onLearnRoute, isLearnEnabled());
}

export function getContextualNavLinksForExposure(
  onLearnRoute: boolean,
  learnEnabled: boolean,
): readonly NavLink[] {
  const links = getPrimaryNavLinksForExposure(learnEnabled);

  if (!onLearnRoute) {
    return links;
  }

  return links.map((link) =>
    link.href.startsWith("#") ? { ...link, href: `/${link.href}` } : link,
  );
}
