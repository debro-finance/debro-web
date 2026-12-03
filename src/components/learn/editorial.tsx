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
          ? "scroll-mt-28 font-semibold tracking-[-0.02em] text-navy"
          : "scroll-mt-28 font-semibold tracking-[-0.015em] text-ink"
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
      className="my-8 rounded-panel bg-surface-secondary px-5 py-6 sm:px-6"
    >
      <p className="text-base font-semibold text-navy">
        {title ?? "Key takeaways"}
      </p>
      <div className="mt-3 space-y-3 text-[15px] leading-[1.75] text-muted-strong [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-2">
        {children}
      </div>
    </aside>
  );
}

function EditorialNote({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <aside
      aria-label={title ?? "Editorial note"}
      className="my-8 border-l-2 border-navy pl-5 text-[15px] leading-[1.75] text-muted-strong"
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
  width,
  height,
}: {
  src: string;
  alt: string;
  caption?: string;
  width: string;
  height: string;
}) {
  return (
    <figure className="my-8 space-y-3">
      <div className="flex min-w-0 justify-center overflow-hidden rounded-panel bg-surface-secondary p-3 sm:p-4">
        <Image
          src={src}
          alt={alt}
          width={Number(width)}
          height={Number(height)}
          sizes="(min-width: 1024px) 720px, 100vw"
          className="h-auto max-h-[70vh] w-auto max-w-full object-contain"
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
    img: ({ src, alt, title }) =>
      typeof src === "string" ? (
        <Image
          src={src}
          alt={alt ?? ""}
          title={title}
          width={1200}
          height={675}
          sizes="(min-width: 1024px) 720px, 100vw"
          className="my-6 h-auto max-h-[70vh] max-w-full rounded-panel object-contain"
        />
      ) : null,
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
      <div className="my-6 max-w-full overflow-x-auto rounded-panel border border-line bg-surface">
        <table className="min-w-[560px] w-full border-collapse text-left text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="border-b border-line-strong">{children}</thead>,
    th: ({ children }) => <th className="bg-surface-secondary px-3 py-2 font-semibold text-ink">{children}</th>,
    td: ({ children }) => <td className="border-t border-line px-3 py-2 align-top">{children}</td>,
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-line-strong pl-4 italic text-muted-strong">
        {children}
      </blockquote>
    ),
    code: ({ children }) => (
      <code className="rounded bg-surface-secondary px-1.5 py-0.5 font-mono text-[0.9em] text-ink">
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="my-6 max-w-full overflow-x-auto rounded-panel bg-navy p-4 text-sm text-white">
        {children}
      </pre>
    ),
    hr: () => <hr className="my-10 border-0 border-t border-line" />,
    strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
  };
}
