import { cn } from "@/lib/utils";

/** Fixed order of fills for the parts of a whole: strongest first, then lighter burgundy steps, then neutral. */
const FILLS = ["bg-primary", "bg-primary-tint", "bg-primary-faint", "bg-silver"] as const;
const SWATCHES = ["bg-primary", "bg-primary-tint", "bg-primary-faint", "bg-silver"] as const;

export type Part = { label: string; value: number };

/**
 * One whole split into parts (claimed / in review / not claimed…): a thin segmented bar with 2px gaps, and a
 * legend that carries the names, counts and shares, so identity never depends on colour alone.
 */
export function Breakdown({ parts, total: totalProp, emptyLabel = "No data yet" }: { parts: Part[]; total?: number; emptyLabel?: string }) {
  const total = totalProp ?? parts.reduce((sum, p) => sum + p.value, 0);
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);

  return (
    <div>
      {total === 0 ? (
        <div className="h-3 rounded-full bg-muted" aria-label={emptyLabel} role="img" />
      ) : (
        <div
          className="flex h-3 gap-0.5 overflow-hidden rounded-full"
          role="img"
          aria-label={parts.map((p) => `${p.label}: ${p.value} (${pct(p.value)}%)`).join(", ")}
        >
          {parts.map((p, i) =>
            p.value > 0 ? (
              <div
                key={p.label}
                className={cn("h-full first:rounded-l-full last:rounded-r-full", FILLS[i % FILLS.length])}
                style={{ flexGrow: p.value, flexBasis: 0, minWidth: 6 }}
                title={`${p.label}: ${p.value} (${pct(p.value)}%)`}
              />
            ) : null,
          )}
        </div>
      )}
      <dl className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {parts.map((p, i) => (
          <div key={p.label} className="flex items-center gap-2.5 text-sm">
            <span className={cn("size-2.5 shrink-0 rounded-full", SWATCHES[i % SWATCHES.length])} aria-hidden="true" />
            <dt className="min-w-0 flex-1 truncate text-body">{p.label}</dt>
            <dd className="tabular-nums">
              <span className="font-medium text-foreground">{p.value}</span>
              <span className="text-muted-foreground"> · {pct(p.value)}%</span>
            </dd>
          </div>
        ))}
      </dl>
      {total === 0 && <p className="mt-3 text-sm text-muted-foreground">{emptyLabel}</p>}
    </div>
  );
}
