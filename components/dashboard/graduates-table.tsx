"use client";

import { Search, Users } from "lucide-react";
import type { GraduatesPage } from "@/lib/coordinator/graduates-list";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Pagination } from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { EmptyState } from "./panel";
import { SearchBox, useListParams } from "./list-controls";

const CLAIM: Record<GraduatesPage["rows"][number]["claimStatus"], { label: string; tone: BadgeTone }> = {
  UNCLAIMED: { label: "Not claimed", tone: "neutral" },
  PENDING_REVIEW: { label: "In review", tone: "warning" },
  CLAIMED: { label: "Active", tone: "success" },
  REVOKED: { label: "Revoked", tone: "danger" },
};
const WORK: Record<string, string> = {
  EMPLOYED_LOCAL: "Employed locally",
  EMPLOYED_ABROAD: "Employed abroad",
  SELF_EMPLOYED: "Self-employed",
  UNEMPLOYED_NEVER_EMPLOYED: "Not yet employed",
  UNEMPLOYED_PREVIOUSLY_EMPLOYED: "Between jobs",
};
const COLS = "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem]";

/**
 * One server-rendered page of graduates. Search, filters and the page live in the URL, so the server only ever
 * sends `pageSize` rows, however large the registry gets.
 */
export function GraduatesTable({
  data,
  showDepartment = false,
  emptyText,
}: {
  data: GraduatesPage;
  showDepartment?: boolean;
  emptyText: string;
}) {
  const { update, get, pending } = useListParams();
  const filtered = Boolean(get("q") || get("department") || get("year") || get("status"));

  if (data.scopeTotal === 0) return <EmptyState icon={Users} title="No graduate records yet" description={emptyText} />;

  return (
    <section className="space-y-4" aria-label="Graduate records">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={get("q")} onSearch={(q) => update({ q }, { replace: true })} placeholder="Name, student no. or program" label="Search graduates" />
        {showDepartment && (
          <NativeSelect value={get("department")} onChange={(e) => update({ department: e.target.value })} aria-label="Department" className="w-56">
            <option value="">All departments</option>
            {data.facets.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </NativeSelect>
        )}
        <NativeSelect value={get("year")} onChange={(e) => update({ year: e.target.value })} aria-label="Graduation year" className="w-36">
          <option value="">Any year</option>
          {data.facets.years.map((y) => <option key={y} value={y}>{y}</option>)}
        </NativeSelect>
        <NativeSelect value={get("status")} onChange={(e) => update({ status: e.target.value })} aria-label="Account status" className="w-40">
          <option value="">Any account</option>
          {Object.entries(CLAIM).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </NativeSelect>
        {filtered && (
          <button
            type="button"
            onClick={() => update({ q: null, department: null, year: null, status: null })}
            className="text-sm font-medium text-primary hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {data.total === 0 ? (
        <EmptyState compact icon={Search} title="No graduates match" description="Try another search or clear a filter." />
      ) : (
        <div className={cn("overflow-hidden rounded-2xl border bg-white transition-opacity", pending && "opacity-60")} aria-busy={pending}>
          <div className={cn("hidden gap-4 border-b bg-muted/50 px-5 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase md:grid", COLS)}>
            <span>Graduate</span>
            <span>{showDepartment ? "Department / program" : "Program"}</span>
            <span>Contact</span>
            <span>Account</span>
          </div>
          <ul className="divide-y">
            {data.rows.map((g) => (
              <li key={g.id} className={cn("grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-5 py-4 md:items-center md:gap-x-4", COLS)}>
                <div className="contents md:flex md:min-w-0 md:items-center md:gap-3">
                  <span className="row-span-4 grid size-10 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary md:row-span-1" aria-hidden="true">
                    {g.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{g.fullName}</p>
                    <p className="truncate text-sm text-muted-foreground">{g.studentNumber} · Class of {g.graduationYear}</p>
                  </div>
                </div>
                <div className="col-start-2 min-w-0 md:col-start-auto">
                  <p className="truncate text-sm">{showDepartment ? g.department : g.program}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {showDepartment ? g.program : (g.major ?? (g.employment ? WORK[g.employment] : "No employment on file"))}
                    {showDepartment && g.employment && ` · ${WORK[g.employment] ?? ""}`}
                  </p>
                </div>
                <div className="col-start-2 min-w-0 text-sm md:col-start-auto">
                  <p className="truncate">{g.email ?? <span className="text-muted-foreground">No email</span>}</p>
                  {g.contactNumber && <p className="truncate text-muted-foreground">{g.contactNumber}</p>}
                </div>
                <div className="col-start-2 md:col-start-auto">
                  <Badge tone={CLAIM[g.claimStatus].tone} dot={g.claimStatus === "PENDING_REVIEW"}>{CLAIM[g.claimStatus].label}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            className="border-t px-5 py-3"
            page={data.page}
            pageCount={data.pageCount}
            pageSize={data.pageSize}
            total={data.total}
            noun={data.total === 1 ? "graduate" : "graduates"}
            onPage={(page) => update({ page })}
            onPageSize={(size) => update({ size, page: 1 })}
          />
        </div>
      )}
    </section>
  );
}
