import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "light" | "outline-light";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,color,border-color] duration-200 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary:
    "bg-navy text-white hover:bg-navy-soft active:bg-navy-deep focus-visible:outline-focus",
  secondary:
    "bg-surface-secondary text-ink hover:bg-control-hover active:bg-active focus-visible:outline-focus",
  light:
    "bg-white text-navy hover:bg-hover active:bg-active focus-visible:outline-white",
  "outline-light":
    "border border-white/30 text-white hover:border-white/55 hover:bg-white/10 active:bg-white/15 focus-visible:outline-white",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-[0.9375rem]",
  lg: "h-12 px-6 text-[0.9375rem] sm:px-7",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}): string {
  return [base, variants[variant], sizes[size], className].filter(Boolean).join(" ");
}

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  "aria-label"?: string;
};

export function ButtonLink({ href, children, variant, size, className, ...rest }: ButtonLinkProps) {
  return (
    <a href={href} className={buttonClasses({ variant, size, className })} {...rest}>
      {children}
    </a>
  );
}
