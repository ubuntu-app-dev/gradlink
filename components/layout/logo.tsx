import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type LogoProps = { className?: string; tone?: "light" | "dark" };

/* Placeholder mark. Swap in the official L-NU seal when you have the asset. */
export function Logo({ className, tone = "light" }: LogoProps) {
  const dark = tone === "dark";
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name}, ${siteConfig.institution}`}
      className={cn(
        "flex items-center gap-2.5 text-xl font-semibold tracking-tight",
        className,
      )}
    >
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
        <rect
          width="28"
          height="28"
          rx="8"
          className={dark ? "fill-white" : "fill-primary"}
        />
        <path
          d="M8 19.5l5-5 3 3 5-6"
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dark ? "stroke-primary" : "stroke-primary-foreground"}
        />
      </svg>
      {siteConfig.name}
      <span
        className={cn(
          "ml-1 border-l pl-3 text-sm font-medium",
          dark
            ? "border-white/30 text-ink-foreground/70"
            : "border-border text-muted-foreground",
        )}
      >
        {siteConfig.short}
      </span>
    </Link>
  );
}
