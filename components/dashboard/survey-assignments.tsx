"use client";

import { ClipboardList, Search } from "lucide-react";
import type { DepartmentSurveyAssignment, SurveyStats } from "@/lib/department/department-surveys-service";
import type { Page } from "@/lib/coordinator/list-query";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedFilter } from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { EmptyState } from "./panel";
import { SearchBox, useListParams } from "./list-controls";

const TONE: Record<DepartmentSurveyAssignment["status"], BadgeTone> = {
  "Not Started": "neutral",
  "In Progress": "warning",
  Submitted: "success",
  Closed: "neutral",
};
const LABEL: Record<DepartmentSurveyAssignment["status"], string> = {
  "Not Started": "Not started",
  "In Progress": "In progress",
  Submitted: "Submitted",
  Closed: "Closed",
};
const COLS = "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_9rem_8rem]";
type Filter = "" | "submitted" | "in-progress" | "not-started" | "closed";

/** One server-rendered page of tracer survey assignments, filterable by progress. */
export function SurveyAssignments({ data, stats }: { data: Page<DepartmentSurveyAssignment>; stats: SurveyStats }) {
  const { update, get, pending } = useListParams();
  const status = (get("status") as Filter) || "";

  if (stats.total === 0)
    return <EmptyState icon={ClipboardList} title="No survey assignments yet" description="Assigned tracer surveys for your graduates will appear here." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={get("q")} onSearch={(q) => update({ q }, { replace: true })} placeholder="Name, student no. or survey" label="Search surveys" />
        <SegmentedFilter<Filter>
          label="Survey progress"
          value={status}
          onChange={(v) => update({ status: v })}
          options={[
            { value: "", label: "All", count: stats.total },
            { value: "submitted", label: "Submitted", count: stats.submitted },
            { value: "in-progress", label: "In progress", count: stats.inProgress },
            { value: "not-started", label: "Not started", count: stats.notStarted },
            { value: "closed", label: "Closed", count: stats.closed },
          ]}
        />
      </div>

      {data.total === 0 ? (
        <EmptyState compact icon={Search} title="Nothing matches" description="Try another search or filter." />
      ) : (
        <div className={cn("overflow-hidden rounded-2xl border bg-white transition-opacity", pending && "opacity-60")} aria-busy={pending}>
          <div className={cn("hidden gap-4 border-b bg-muted/50 px-5 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase md:grid", COLS)}>
            <span>Graduate</span>
            <span>Survey</span>
            <span>Status</span>
            <span className="text-right">Due</span>
          </div>
          <ul className="divide-y">
            {data.rows.map((s) => (
              <li key={s.id} className={cn("grid gap-x-4 gap-y-2 px-5 py-4 md:items-center", COLS)}>
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.graduateName}</p>
                  <p className="truncate text-sm text-muted-foreground">{s.studentNumber} · {s.program} · {s.graduationYear}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm">{s.surveyTitle}</p>
                  {s.status === "In Progress" && s.progress != null && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progress" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-primary" style={{ width: `${s.progress}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums">{s.progress}%</span>
                    </div>
                  )}
                </div>
                <div><Badge tone={TONE[s.status]} dot={s.status === "In Progress"}>{LABEL[s.status]}</Badge></div>
                <p className="text-sm text-muted-foreground md:text-right">{s.dueLabel}</p>
              </li>
            ))}
          </ul>
          <Pagination
            className="border-t px-5 py-3"
            page={data.page}
            pageCount={data.pageCount}
            pageSize={data.pageSize}
            total={data.total}
            noun="assignments"
            onPage={(page) => update({ page })}
            onPageSize={(size) => update({ size, page: 1 })}
          />
        </div>
      )}
    </div>
  );
}
