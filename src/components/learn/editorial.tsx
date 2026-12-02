import Image from "next/image";
import type { ReactNode } from "react";
import type { MDXComponents } from "mdx/types";

import type { LearnSource } from "@/lib/learn/schema";
import {
  getRenderedHeading,
  reactNodeToText,
} from "@/lib/learn/table-of-contents";

function LearnHeading({
  level,
  children,
}: {
  level: 2 | 3;
  children?: ReactNode;
}) {
  const { id } = getRenderedHeading(reactNodeToText(children));
  const Tag = level === 2 ? "h2" : "h3";

  return (
    <Tag
      id={id || undefined}
      className={
        level === 2
          ? "scroll-mt-28 text-2xl font-semibold tracking-[-0.02em] text-navy sm:text-3xl"
          : "scroll-mt-28 text-xl font-semibold tracking-[-0.015em] text-ink"
      }
    >
      {children}
    </Tag>
  );
}

function KeyTakeaways({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <aside
      aria-label={title ?? "Key takeaways"}
      className="rounded-panel border border-line bg-surface p-5 sm:p-6"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-navy">
        {title ?? "Key takeaways"}
      </p>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-strong">
        {children}
      </div>
    </aside>
  );
}

function EditorialNote({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <aside
      aria-label={title ?? "Editorial note"}
      className="rounded-panel border-l-4 border-navy bg-surface-secondary p-5 text-sm leading-relaxed text-muted-strong"
    >
      <p className="font-semibold text-ink">{title ?? "Editorial note"}</p>
      <div className="mt-2 space-y-2">{children}</div>
    </aside>
  );
}

function Figure({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption?: string;
}) {
  return (
    <figure className="space-y-3">
      <div className="relative aspect-[16/9] overflow-hidden rounded-panel border border-line bg-surface-secondary">
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 1024px) 720px, 100vw"
          className="object-cover"
        />
      </div>
      {caption ? (
        <figcaption className="text-sm leading-relaxed text-muted">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

function Citation({
  source,
  sources,
}: {
  source: string;
  sources: LearnSource[];
}) {
  const index = sources.findIndex((item) => item.id === source);
  if (index < 0) {
    return null;
  }

  const item = sources[index];
  return (
    <sup>
      <a
        href={`#source-${source}`}
        aria-label={`Source ${index + 1}: ${item?.title ?? source}`}
        className="ml-0.5 text-xs font-semibold text-navy underline-offset-2 hover:underline"
      >
        [{index + 1}]
      </a>
    </sup>
  );
}

export function createLearnMdxComponents(sources: LearnSource[]): MDXComponents {
  return {
    h2: ({ children }) => <LearnHeading level={2}>{children}</LearnHeading>,
    h3: ({ children }) => <LearnHeading level={3}>{children}</LearnHeading>,
    KeyTakeaways,
    EditorialNote,
    Figure,
    Citation: ({ source }: { source?: string }) =>
      source ? <Citation source={source} sources={sources} /> : null,
    a: ({ href, children }) => {
      const external = typeof href === "string" && /^https?:\/\//.test(href);
      return (
        <a
          href={href}
          className="text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
          {...(external ? { rel: "noopener noreferrer" } : {})}
        >
          {children}
        </a>
      );
    },
    table: ({ children }) => (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="border-b border-line-strong">{children}</thead>,
    th: ({ children }) => <th className="px-3 py-2 font-semibold text-ink">{children}</th>,
    td: ({ children }) => <td className="border-t border-line px-3 py-2 align-top">{children}</td>,
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-line-strong pl-4 italic text-muted-strong">
        {children}
      </blockquote>
    ),
  };
}
