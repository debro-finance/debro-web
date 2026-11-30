type InputVariant = "filled" | "outlined";

type InputClassesOptions = {
  invalid?: boolean;
  variant?: InputVariant;
  className?: string;
};

export function inputClasses({
  invalid = false,
  variant = "filled",
  className = "",
}: InputClassesOptions = {}): string {
  const base = [
    "block h-12 w-full rounded-input px-4 text-base text-ink transition-[background-color,border-color,color] placeholder:text-muted",
    "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
    "disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-disabled-fg",
  ];

  const variants: Record<InputVariant, string> = {
    filled: [
      "bg-surface-secondary border-0 border-b",
      invalid ? "border-error focus:border-b-error" : "border-line-strong focus:border-b-focus",
    ].join(" "),
    outlined: [
      "border bg-surface",
      invalid ? "border-error" : "border-line-strong",
    ].join(" "),
  };

  return [...base, variants[variant], className].filter(Boolean).join(" ");
}
