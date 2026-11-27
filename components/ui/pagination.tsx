"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { NativeSelect } from "./native-select";

/** Page numbers to show: always the first and last, the current one with a neighbour each side, gaps as "…". */
function pages(current: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count));
  if (current <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (current >= count - 2) [count - 3, count - 2, count - 1].forEach((p) => set.add(p));
  const sorted = [...set].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["gap" as const, p] : [p]));
}

/**
 * "Showing 26–50 of 123", page buttons, and rows per page. Works for server paging (onPage updates the URL) and for
 * client paging alike.
 */
export function Pagination({
  page,
  pageCount,
  pageSize,
  total,
  onPage,
  onPageSize,
  pageSizes = [10, 25, 50, 100],
  noun = "results",
  className,
}: {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  pageSizes?: readonly number[];
  noun?: string;
  className?: string;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const btn =
    "grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-medium tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3", className)}>
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Showing <span className="font-medium text-foreground">{from}–{to}</span> of{" "}
        <span className="font-medium text-foreground">{total.toLocaleString()}</span> {noun}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {onPageSize && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Rows
            <NativeSelect value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} compact className="w-20">
              {pageSizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </NativeSelect>
          </label>
        )}
        {pageCount > 1 && (
          <div className="flex items-center gap-1">
            <button type="button" className={cn(btn, "hover:bg-muted")} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </button>
            {/* Phones: just "3 / 12". Wider: the numbered buttons. */}
            <span className="px-2 text-sm tabular-nums sm:hidden">{page} / {pageCount}</span>
            <div className="hidden items-center gap-1 sm:flex">
              {pages(page, pageCount).map((p, i) =>
                p === "gap" ? (
                  <span key={`gap-${i}`} className="w-6 text-center text-muted-foreground" aria-hidden="true">…</span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onPage(p)}
                    aria-current={p === page ? "page" : undefined}
                    aria-label={`Page ${p}`}
                    className={cn(btn, p === page ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
                  >
                    {p}
                  </button>
                ),
              )}
            </div>
            <button type="button" className={cn(btn, "hover:bg-muted")} onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

/** Client-side paging for short lists already in memory (jobs, events…). */
export function paginate<T>(rows: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return { rows: rows.slice((current - 1) * pageSize, current * pageSize), page: current, pageCount };
}

/**
 * Paging for a list already in memory. Pass `resetKey` (e.g. the active filter) so changing it goes back to page 1.
 * Spread `bind` onto <Pagination>.
 */
export function useClientPage<T>(all: T[], pageSize = 10, resetKey?: string) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const page = state.key === resetKey ? state.page : 1;
  const { rows, page: current, pageCount } = paginate(all, page, pageSize);
  return {
    rows,
    bind: {
      page: current,
      pageCount,
      pageSize,
      total: all.length,
      onPage: (p: number) => setState({ page: p, key: resetKey }),
    },
  };
}
