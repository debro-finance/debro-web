import type { LearnLevel } from "@/lib/learn/schema";

export function DifficultyIndicator({
  level,
  className = "",
}: {
  level: LearnLevel;
  className?: string;
}) {
  const emphasized = level === "Beginner" ? 1 : level === "Intermediate" ? 2 : 3;

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 18 16"
        className="h-4 w-[18px]"
        fill="none"
      >
        {[0, 1, 2].map((index) => (
          <rect
            key={index}
            x={index * 6 + 1}
            y={12 - index * 4}
            width="4"
            height={4 + index * 4}
            rx="1"
            className={index < emphasized ? "fill-navy" : "fill-chart-neutral"}
          />
        ))}
      </svg>
      <span>{level}</span>
    </span>
  );
}
