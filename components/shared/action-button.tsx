import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ActionButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "outline";
  /** "dark" is for burgundy grounds, "light" for the paper ground. */
  tone?: "light" | "dark";
  arrow?: boolean;
  className?: string;
  onClick?: () => void;
};

const styles = {
  light: {
    solid:
      "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25",
    outline: "border-foreground/70 text-foreground hover:bg-muted",
  },
  dark: {
    solid:
      "bg-white text-ink hover:bg-silver hover:shadow-lg hover:shadow-black/30",
    outline: "border-white/40 text-ink-foreground hover:bg-white/10",
  },
};

export function ActionButton({
  href,
  children,
  variant = "solid",
  tone = "light",
  arrow = false,
  className,
  onClick,
}: ActionButtonProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-transparent px-6 font-medium whitespace-nowrap",
        "transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 active:translate-y-0",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        styles[tone][variant],
        className,
      )}
    >
      {children}
      {arrow && (
        <ArrowRight
          className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
          aria-hidden="true"
        />
      )}
    </Link>
  );
}
