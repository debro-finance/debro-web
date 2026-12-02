import { getContextualNavLinksForExposure, LEARN_PATH } from "@/lib/site";

import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/brand/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";

export function SiteHeader({
  learnEnabled = false,
  onLearnRoute = false,
}: {
  learnEnabled?: boolean;
  onLearnRoute?: boolean;
}) {
  const navLinks = getContextualNavLinksForExposure(onLearnRoute, learnEnabled);
  const waitlistHref = onLearnRoute ? "/#waitlist" : "#waitlist";

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <Container className="relative flex h-16 items-center justify-between gap-4 lg:h-20">
        <a
          href={onLearnRoute ? "/" : "#"}
          aria-label={onLearnRoute ? "DeBro home" : "Scroll to top"}
          className="cursor-pointer"
        >
          <Logo preload className="h-[1.35rem] w-auto sm:h-6" />
        </a>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={
                    learnEnabled && link.href === LEARN_PATH && onLearnRoute
                      ? "page"
                      : undefined
                  }
                  className={
                    learnEnabled && link.href === LEARN_PATH && onLearnRoute
                      ? "text-sm font-semibold text-navy"
                      : "text-sm font-medium text-muted-strong transition-colors hover:text-ink"
                  }
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ButtonLink href={waitlistHref} className="max-sm:hidden">
            Join the waitlist
          </ButtonLink>
          <MobileMenu
            links={navLinks}
            waitlistHref={waitlistHref}
            activeLearn={learnEnabled && onLearnRoute}
          />
        </div>
      </Container>
    </header>
  );
}
