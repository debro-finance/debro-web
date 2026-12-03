import { ButtonLink } from "@/components/ui/button";

export function LearnWaitlistCta({ inReadingColumn = false }: { inReadingColumn?: boolean }) {
  return (
    <aside
      aria-label="Join the DeBro waitlist"
      className={[
        "rounded-editorial bg-navy px-6 py-6 text-white sm:px-10 sm:py-10",
        inReadingColumn ? "mt-12" : "mt-16 sm:mt-20",
      ].join(" ")}
    >
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="max-w-xl">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
            A simpler way to invest.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">
            Discover DeBro and be among the first to hear when we launch.
          </p>
        </div>
        <ButtonLink href="/#waitlist" variant="light" size="lg" className="shrink-0">
          Join the waitlist
        </ButtonLink>
      </div>
    </aside>
  );
}
