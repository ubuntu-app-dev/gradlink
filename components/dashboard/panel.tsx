import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** The white card every dashboard section sits in, with an optional "View all" style link in its header. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: { label: string; href: string } | React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const link = action && typeof action === "object" && "href" in action ? action : null;
  return (
    <section className={cn("rounded-2xl border bg-white", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-lg font-medium tracking-tight">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {link ? (
            <Link href={link.href} className="group inline-flex shrink-0 items-center gap-1 pt-1 text-sm font-medium whitespace-nowrap text-primary hover:underline">
              {link.label}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : (
            (action as React.ReactNode)
          )}
        </header>
      )}
      <div className={cn("p-5 sm:p-6", (title || action) && "pt-4 sm:pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** What a list shows when it has nothing in it: says why, and what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border border-dashed bg-white/60 text-center",
        compact ? "px-6 py-8" : "px-6 py-14",
      )}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-4 font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** A labelled bar for shares of a whole (claimed vs unclaimed, response rate…). Brand colours only. */
export function Meter({
  label,
  value,
  total,
  tone = "brand",
}: {
  label: string;
  value: number;
  total: number;
  tone?: "brand" | "soft" | "success" | "warning";
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-body">{label}</span>
        <span className="tabular-nums">
          <span className="font-medium text-foreground">{value}</span>
          <span className="text-muted-foreground"> · {pct}%</span>
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-700",
            tone === "brand" && "bg-primary",
            tone === "soft" && "bg-primary-tint",
            tone === "success" && "bg-success",
            tone === "warning" && "bg-warning",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
