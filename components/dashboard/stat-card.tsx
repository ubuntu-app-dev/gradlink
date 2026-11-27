import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One headline number. With `href` the whole card is a link; with `attention` (something is waiting on the
 * coordinator) it switches to the warm warning tone so it stands out from the plain counts around it.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  attention = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  attention?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-10 place-items-center rounded-xl",
            attention ? "bg-warning text-white" : "bg-primary-soft text-primary",
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        {href && (
          <ArrowUpRight
            className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="mt-5 text-3xl font-medium tracking-tight tabular-nums">{value}</p>
      <p className={cn("mt-1 text-sm font-medium", attention ? "text-warning" : "text-foreground")}>{label}</p>
      {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
    </>
  );
  const className = cn(
    "group flex h-full flex-col rounded-2xl border p-5 transition-[border-color,box-shadow,transform] duration-200",
    attention ? "border-warning/30 bg-warning-soft" : "bg-white",
    href && "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_18px_40px_-28px_rgb(43_9_20/0.5)] motion-reduce:hover:translate-y-0",
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Grid that fits 2–4 stat cards per row without leaving an orphan on wide screens. */
export function StatGrid({ children, columns = 4 }: { children: React.ReactNode; columns?: 3 | 4 | 5 }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-4",
        columns === 3 && "lg:grid-cols-3",
        columns === 4 && "lg:grid-cols-4",
        columns === 5 && "lg:grid-cols-5",
      )}
    >
      {children}
    </div>
  );
}
