import {
  getContextualNavLinks,
  WAITLIST_HREF,
  isLearnEnabled,
  LEARN_EDITORIAL_POLICY_PATH,
  LEARN_PATH,
} from "@/lib/site";
import Link from "next/link";
import Image from "next/image";

import { Container } from "@/components/ui/container";
import { Logo } from "@/components/brand/logo";

export function SiteFooter({
  onLearnRoute = false,
  learnEnabled = isLearnEnabled(),
}: {
  onLearnRoute?: boolean;
  learnEnabled?: boolean;
}) {
  const year = new Date().getFullYear();
  const waitlistHref = onLearnRoute ? "/#waitlist" : WAITLIST_HREF;
  const navLinks = getContextualNavLinks(onLearnRoute);

  return (
    <footer className="bg-navy text-white">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <a href={onLearnRoute ? "/" : "#main"} aria-label={onLearnRoute ? "DeBro home" : "DeBro — back to top"} className="inline-flex rounded-sm focus-visible:outline-white">
              <Logo variant="white" className="h-6 w-auto" />
            </a>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/65">
              Explore global investment opportunities in tokenized stocks and financial assets.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white/70">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success-surface" />
              Prelaunch
            </p>
            <nav aria-label="Social media" className="mt-4 flex items-center gap-2">
              <a
                href="https://x.com/debrofinance"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DeBro on X"
                className="inline-flex size-10 items-center justify-center rounded-full opacity-70 transition hover:bg-white/10 hover:opacity-100 focus-visible:outline-white"
              >
                <Image
                  src="/assets/social/x.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="brightness-0 invert"
                />
              </a>
              <a
                href="https://www.instagram.com/debro.finance/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DeBro on Instagram"
                className="inline-flex size-10 items-center justify-center rounded-full opacity-70 transition hover:bg-white/10 hover:opacity-100 focus-visible:outline-white"
              >
                <Image
                  src="/assets/social/instragram.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="brightness-0 invert"
                />
              </a>
              <a
                href="mailto:hello@debro.finance"
                aria-label="Email DeBro at hello@debro.finance"
                className="inline-flex size-10 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </a>
            </nav>
          </div>

          <nav aria-label="Footer">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
              Explore
            </h2>
            <ul className="mt-4 space-y-3">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-white"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              {learnEnabled && navLinks.every((link) => link.label !== "Learn") ? (
                <li>
                  <Link
                    href={LEARN_PATH}
                    className="text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-white"
                  >
                    Learn
                  </Link>
                </li>
              ) : null}
              {learnEnabled ? (
                <li>
                  <a
                    href={LEARN_EDITORIAL_POLICY_PATH}
                    className="text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-white"
                  >
                    Editorial policy
                  </a>
                </li>
              ) : null}
              <li>
                <a
                  href={waitlistHref}
                  className="text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-white"
                >
                  Join the waitlist
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">
              Waitlist privacy
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              Your email is kept private and used exclusively to announce DeBro&apos;s launch. No
              newsletters, advertising, or account creation. Your information will be deleted after
              the launch announcement.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              For privacy inquiries or deletion requests, contact{" "}
              <a className="underline underline-offset-4 hover:underline focus-visible:outline-white" href="mailto:privacy@debro.finance">
                privacy@debro.finance
              </a>
              .
            </p>
            <a
              href="/waitlist-privacy"
              className="mt-4 inline-flex text-sm font-medium text-white underline-offset-4 hover:underline focus-visible:outline-white"
            >
              Read our privacy notice
            </a>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <p className="max-w-4xl text-xs leading-relaxed text-white/55">
            Tokenized assets involve risk, and a token may not provide direct ownership of an
            underlying asset. Nothing on this website is investment advice or an offer to buy or
            sell a financial instrument.
          </p>
          <p className="mt-6 text-xs text-white/55">© {year} DeBro. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
