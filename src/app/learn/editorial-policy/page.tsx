import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LearnShell } from "@/components/learn/learn-shell";
import { Container } from "@/components/ui/container";
import { buildEditorialPolicyMetadata } from "@/lib/seo";
import { isLearnEnabled } from "@/lib/site";

export const dynamic = "force-static";

export const metadata: Metadata = isLearnEnabled()
  ? buildEditorialPolicyMetadata()
  : {
      title: "Editorial Policy",
      robots: { index: false, follow: false },
    };

export default function EditorialPolicyPage() {
  if (!isLearnEnabled()) {
    notFound();
  }

  return (
    <LearnShell>
      <Container className="max-w-3xl py-12 sm:py-16">
        <article className="space-y-10">
          <header className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-navy">
              DeBro Learn
            </p>
            <h1 className="text-balance text-4xl font-semibold tracking-[-0.035em] text-navy sm:text-5xl">
              Editorial policy
            </h1>
            <p className="text-base leading-relaxed text-muted-strong sm:text-lg">
              DeBro Learn publishes educational material about tokenized assets, investing,
              financial markets, and blockchain infrastructure. This policy explains how we
              research, review, update, and correct that material.
            </p>
          </header>

          <section aria-labelledby="purpose" className="space-y-4">
            <h2 id="purpose" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              Purpose and scope
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Our goal is to make complex financial and technical subjects clearer without
              overstating what any product, token, or market structure provides. Learn content
              is educational. It is not investment, legal, tax, or accounting advice, and it is
              not an offer to buy or sell a financial instrument.
            </p>
          </section>

          <section aria-labelledby="research" className="space-y-4">
            <h2 id="research" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              Research and sourcing
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Writers prefer primary sources such as issuer documentation, regulatory filings,
              official product terms, and recognized market references. Claims that depend on
              an issuer&apos;s structure should identify that dependence rather than generalize
              across the market. Sources are listed with access dates so readers can inspect the
              material we relied on.
            </p>
            <p className="leading-relaxed text-muted-strong">
              We distinguish economic exposure from legal ownership. A token&apos;s rights,
              restrictions, redemption terms, and transferability depend on its issuer and
              structure. We do not assume that one product&apos;s terms apply to another.
            </p>
          </section>

          <section aria-labelledby="review" className="space-y-4">
            <h2 id="review" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              Human review before publication
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Every article receives human editorial review before publication. Review covers
              factual accuracy, source quality, claim qualification, risk disclosure, internal
              links, accessibility, and adherence to this policy. No autonomous financial content
              publication is authorized.
            </p>
            <p className="leading-relaxed text-muted-strong">
              AI-assisted research and drafting may be used, but it is not a substitute for
              human verification. Authors and reviewers remain responsible for the published
              result.
            </p>
          </section>

          <section aria-labelledby="updates" className="space-y-4">
            <h2 id="updates" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              Updates and corrections
            </h2>
            <p className="leading-relaxed text-muted-strong">
              We review general educational content approximately every six months and update it
              sooner when an issuer, regulatory, or product change is material. Meaningful
              revisions are reflected in the article&apos;s update date. Corrections should be
              specific, traceable, and reviewed before they are published.
            </p>
          </section>

          <section aria-labelledby="independence" className="space-y-4">
            <h2
              id="independence"
              className="text-2xl font-semibold tracking-[-0.02em] text-ink"
            >
              Independence and commercial relationships
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Educational content should not be used to imply guaranteed returns, safety,
              liquidity, regulatory approval, or unrestricted access. Where DeBro has a relevant
              commercial relationship, the article should disclose it clearly. Marketing language
              does not replace balanced discussion of benefits, risks, and limitations.
            </p>
          </section>

          <section aria-labelledby="contact" className="space-y-4">
            <h2 id="contact" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
              Contact
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Questions about this policy can be sent to the DeBro team using the contact details
              published in the site footer.
            </p>
          </section>
        </article>
      </Container>
    </LearnShell>
  );
}
