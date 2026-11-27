"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { BadgeCheck, Briefcase, Search } from "lucide-react";
import type { EmploymentPage } from "@/lib/coordinator/employment-list";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedFilter } from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { EmptyState } from "./panel";
import { SearchBox, useListParams } from "./list-controls";

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  EMPLOYED_LOCAL: { label: "Employed locally", tone: "success" },
  EMPLOYED_ABROAD: { label: "Employed abroad", tone: "success" },
  SELF_EMPLOYED: { label: "Self-employed", tone: "success" },
  UNEMPLOYED_NEVER_EMPLOYED: { label: "Not yet employed", tone: "neutral" },
  UNEMPLOYED_PREVIOUSLY_EMPLOYED: { label: "Between jobs", tone: "neutral" },
};
const statusOf = (s: string) => STATUS[s] ?? { label: s.replace(/_/g, " ").toLowerCase(), tone: "neutral" as const };
const cap = (s: string | null | undefined) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null);
const ago = (iso: string) => formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
const COLS = "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_10rem_9rem]";

/** One server-rendered page of employment records, shared by both coordinator portals. */
export function EmploymentRecords({ data, emptyText }: { data: EmploymentPage; emptyText: string }) {
  const { update, get, pending } = useListParams();
  const scope = get("scope") === "all" ? "all" : "current";

  if (data.scopeTotal === 0) return <EmptyState icon={Briefcase} title="No employment records yet" description={emptyText} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={get("q")} onSearch={(q) => update({ q }, { replace: true })} placeholder="Name, employer or position" label="Search records" />
        <NativeSelect value={get("status")} onChange={(e) => update({ status: e.target.value })} aria-label="Employment status" className="w-48">
          <option value="">Any status</option>
          {Object.entries(STATUS).map(([v, { label }]) => <option key={v} value={v}>{label}</option>)}
        </NativeSelect>
        <SegmentedFilter
          label="Which records"
          value={scope}
          onChange={(v) => update({ scope: v === "current" ? null : v })}
          options={[
            { value: "current", label: "Current jobs" },
            { value: "all", label: "Include history" },
          ]}
        />
      </div>

      {data.total === 0 ? (
        <EmptyState compact icon={Search} title="No records match" description="Try another search or filter." />
      ) : (
        <div className={cn("overflow-hidden rounded-2xl border bg-white transition-opacity", pending && "opacity-60")} aria-busy={pending}>
          <div className={cn("hidden gap-4 border-b bg-muted/50 px-5 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase md:grid", COLS)}>
            <span>Graduate</span>
            <span>Work</span>
            <span>Status</span>
            <span className="text-right">Since</span>
          </div>
          <ul className="divide-y">
            {data.rows.map((r) => {
              const s = statusOf(r.status);
              const work = [r.position, r.employer].filter(Boolean).join(" at ");
              const details = [cap(r.employmentType), cap(r.industry)].filter(Boolean).join(" · ");
              return (
                <li key={r.id} className={cn("grid gap-x-4 gap-y-2 px-5 py-4 md:items-center", COLS)}>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.graduateName}</p>
                    <p className="truncate text-sm text-muted-foreground">{r.studentNumber} · {r.program} · {r.graduationYear}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate">{work || <span className="text-muted-foreground">—</span>}</p>
                    {details && <p className="truncate text-sm text-muted-foreground">{details}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={s.tone}>{s.label}</Badge>
                    {r.verification === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 text-xs text-success">
                        <BadgeCheck className="size-3.5" aria-hidden="true" />Verified
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Self-reported</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground md:text-right">
                    {r.isCurrent ? ago(r.startDate) : `Ended ${r.endedAt ? ago(r.endedAt) : ""}`}
                  </p>
                </li>
              );
            })}
          </ul>
          <Pagination
            className="border-t px-5 py-3"
            page={data.page}
            pageCount={data.pageCount}
            pageSize={data.pageSize}
            total={data.total}
            noun={data.total === 1 ? "record" : "records"}
            onPage={(page) => update({ page })}
            onPageSize={(size) => update({ size, page: 1 })}
          />
        </div>
      )}
    </div>
  );
}
