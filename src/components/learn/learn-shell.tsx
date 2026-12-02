import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { LEARN_EDITORIAL_POLICY_PATH, LEARN_PATH } from "@/lib/site";

export function LearnShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <Container className="flex min-h-16 items-center justify-between gap-4 py-4">
          <Link href="/" aria-label="DeBro home" className="inline-flex rounded-sm">
            <Logo className="h-[1.35rem] w-auto sm:h-6" />
          </Link>
          <nav aria-label="Learn" className="flex items-center gap-5 text-sm">
            <Link
              href={LEARN_PATH}
              className="font-medium text-muted-strong underline-offset-4 hover:text-navy hover:underline"
            >
              Learn
            </Link>
            <Link
              href="/"
              className="text-muted-strong underline-offset-4 hover:text-navy hover:underline"
            >
              DeBro home
            </Link>
          </nav>
        </Container>
      </header>

      <main id="main" className="min-h-screen">
        {children}
      </main>

      <footer className="border-t border-line bg-surface">
        <Container className="space-y-4 py-10 text-xs leading-relaxed text-muted">
          <p className="max-w-3xl">
            DeBro Learn is educational content only. Nothing on this site is investment
            advice or an offer to buy or sell a financial instrument. Tokenized assets
            involve risk, and a token may not provide direct ownership of an underlying
            asset.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={LEARN_EDITORIAL_POLICY_PATH} className="underline-offset-4 hover:underline">
              Editorial policy
            </Link>
            <Link href="/waitlist-privacy" className="underline-offset-4 hover:underline">
              Waitlist privacy
            </Link>
          </div>
        </Container>
      </footer>
    </>
  );
}
