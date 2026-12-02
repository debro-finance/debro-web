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

const sectionHeadingClassName =
  "text-[24px] font-semibold tracking-[-0.02em] text-navy sm:text-[26px] lg:text-[28px]";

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
            <h1 className="text-balance text-[32px] font-semibold tracking-[-0.035em] text-navy sm:text-[40px] lg:text-[48px]">
              Editorial policy
            </h1>
            <p className="text-base leading-relaxed text-muted-strong sm:text-lg">
              DeBro Learn provides educational content about tokenized assets, investing,
              financial markets, and blockchain infrastructure. This policy explains how we
              research, prepare, review, and maintain our content.
            </p>
          </header>

          <section aria-labelledby="purpose" className="space-y-4">
            <h2 id="purpose" className={sectionHeadingClassName}>
              Our purpose
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Our goal is to make financial and technical concepts easier to understand, helping
              readers develop a clearer understanding of the instruments, markets, and
              technologies they encounter.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Education comes before promotion. Our content is intended to inform readers, not
              persuade them to purchase a particular investment.
            </p>
          </section>

          <section aria-labelledby="standards" className="space-y-4">
            <h2 id="standards" className={sectionHeadingClassName}>
              Editorial standards
            </h2>
            <p className="leading-relaxed text-muted-strong">
              We aim to publish clear, accurate, accessible, and balanced educational content.
            </p>
            <p className="leading-relaxed text-muted-strong">
              We distinguish facts from interpretation, explain relevant limitations, and avoid
              presenting potential benefits as guaranteed outcomes. We also distinguish economic
              exposure, legal ownership, and control over digital assets.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Illustrative examples are identified as hypothetical and are not presented as
              actual market performance.
            </p>
          </section>

          <section aria-labelledby="research" className="space-y-4">
            <h2 id="research" className={sectionHeadingClassName}>
              Research and sources
            </h2>
            <p className="leading-relaxed text-muted-strong">
              We prioritize primary sources, including regulatory publications, official product
              documentation, legal disclosures, technical specifications, and recognized
              financial institutions.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Where an explanation depends on a particular issuer, product, or jurisdiction, we
              identify that context rather than generalizing across the market.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Articles include references and source access dates so readers can independently
              examine the information presented.
            </p>
          </section>

          <section aria-labelledby="ai" className="space-y-4">
            <h2 id="ai" className={sectionHeadingClassName}>
              Use of AI
            </h2>
            <p className="leading-relaxed text-muted-strong">
              We may use artificial intelligence to assist with research, drafting, editing, and
              visual production.
            </p>
            <p className="leading-relaxed text-muted-strong">
              AI-generated output is not treated as an authoritative source. Factual claims must
              be verified against appropriate references, and all content is subject to human
              review before publication.
            </p>
            <p className="leading-relaxed text-muted-strong">
              DeBro remains responsible for its published editorial content.
            </p>
          </section>

          <section aria-labelledby="review" className="space-y-4">
            <h2 id="review" className={sectionHeadingClassName}>
              Review process
            </h2>
            <p className="leading-relaxed text-muted-strong">
              Before publication, articles are reviewed for factual accuracy, source quality,
              clarity, relevant risks, accessibility, and consistency with this policy.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Our content is published under the institutional byline DeBro Editorial. No article
              is published autonomously without human approval.
            </p>
          </section>

          <section aria-labelledby="independence" className="space-y-4">
            <h2 id="independence" className={sectionHeadingClassName}>
              Conflicts of interest
            </h2>
            <p className="leading-relaxed text-muted-strong">
              DeBro is developing a platform for investing in tokenized assets and may discuss
              technologies, issuers, and financial infrastructure relevant to its products.
            </p>
            <p className="leading-relaxed text-muted-strong">
              We prioritize general educational explanations and use specific providers as
              examples when they improve understanding. Relevant commercial relationships and
              integrations are disclosed where appropriate.
            </p>
            <p className="leading-relaxed text-muted-strong">
              References to a provider do not constitute endorsements or investment
              recommendations. Commercial interests must not replace balanced discussion of an
              instrument&apos;s benefits, limitations, and risks.
            </p>
          </section>

          <section aria-labelledby="updates" className="space-y-4">
            <h2 id="updates" className={sectionHeadingClassName}>
              Corrections and updates
            </h2>
            <p className="leading-relaxed text-muted-strong">
              We aim to review educational content approximately every six months and sooner when
              material product, regulatory, or technical changes occur.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Meaningful revisions are reflected in the article&apos;s update date. When factual
              errors are identified, we aim to correct them promptly and transparently.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Readers may report potential errors or request clarification by contacting{" "}
              <a
                className="underline underline-offset-4 hover:text-navy"
                href="mailto:hello@debro.finance"
              >
                hello@debro.finance
              </a>
              .
            </p>
          </section>

          <section aria-labelledby="disclaimer" className="space-y-4">
            <h2 id="disclaimer" className={sectionHeadingClassName}>
              Educational disclaimer
            </h2>
            <p className="leading-relaxed text-muted-strong">
              DeBro Learn provides educational information, not investment, legal, tax, or
              accounting advice.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Nothing in our content constitutes an offer, solicitation, or recommendation to buy
              or sell a financial instrument.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Tokenized assets involve financial, operational, technological, and legal risks.
              Rights, restrictions, and product availability vary by instrument and jurisdiction.
            </p>
            <p className="leading-relaxed text-muted-strong">
              Readers should consult the applicable product documentation and seek independent
              professional advice where appropriate.
            </p>
          </section>
        </article>
      </Container>
    </LearnShell>
  );
}
