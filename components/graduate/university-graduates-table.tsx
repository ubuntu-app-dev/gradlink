"use client";

import { useMemo, useState } from "react";
import type { UniversityGraduate } from "@/lib/university/university-graduates-service";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const CLAIM_LABEL: Record<UniversityGraduate["claimStatus"], { label: string; className: string }> = {
  UNCLAIMED: { label: "Not claimed", className: "bg-muted text-muted-foreground" },
  PENDING_REVIEW: { label: "Awaiting dept. approval", className: "bg-amber-100 text-amber-800" },
  CLAIMED: { label: "Claimed", className: "bg-green-100 text-green-800" },
  REVOKED: { label: "Revoked", className: "bg-red-100 text-red-800" },
};

const PAGE = 50;

/** Searchable, filterable list. Rendering is paged so a 5,000-row registry stays fast. */
export function UniversityGraduatesTable({ graduates }: { graduates: UniversityGraduate[] }) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [shown, setShown] = useState(PAGE);

  const departments = useMemo(() => [...new Set(graduates.map((g) => g.department))].sort(), [graduates]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return graduates.filter(
      (g) =>
        (!department || g.department === department) &&
        (!status || g.claimStatus === status) &&
        (!q || g.fullName.toLowerCase().includes(q) || g.studentNumber.toLowerCase().includes(q) || g.program.toLowerCase().includes(q)),
    );
  }, [graduates, query, department, status]);

  const select = "h-10 rounded-md border bg-white px-3 text-sm";

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
          placeholder="Search name, student number or program"
          className="max-w-xs"
          aria-label="Search graduates"
        />
        <select className={select} value={department} onChange={(e) => { setDepartment(e.target.value); setShown(PAGE); }} aria-label="Department">
          <option value="">All departments</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className={select} value={status} onChange={(e) => { setStatus(e.target.value); setShown(PAGE); }} aria-label="Claim status">
          <option value="">Any status</option>
          {Object.entries(CLAIM_LABEL).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="ml-auto text-sm text-muted-foreground">{filtered.length} of {graduates.length}</span>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-muted p-6 text-body">
          {graduates.length === 0 ? "No graduate records yet. Import the registrar's CSV above." : "No graduates match these filters."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="p-3 font-medium">Graduate</th>
                <th className="p-3 font-medium">Department / Program</th>
                <th className="p-3 font-medium">Year</th>
                <th className="p-3 font-medium">Contact</th>
                <th className="p-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, shown).map((g) => (
                <tr key={g.id} className="border-t align-top">
                  <td className="p-3">
                    <div className="font-medium">{g.fullName}</div>
                    <div className="text-xs text-muted-foreground">{g.studentNumber}</div>
                  </td>
                  <td className="p-3">
                    <div>{g.department}</div>
                    <div className="text-xs text-muted-foreground">{g.program}{g.major ? ` · ${g.major}` : ""}</div>
                  </td>
                  <td className="p-3">{g.graduationYear}</td>
                  <td className="p-3">
                    <div>{g.email ?? "—"}</div>
                    {g.contactNumber && <div className="text-xs text-muted-foreground">{g.contactNumber}</div>}
                  </td>
                  <td className="p-3">
                    <span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", CLAIM_LABEL[g.claimStatus].className)}>
                      {CLAIM_LABEL[g.claimStatus].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown < filtered.length && (
            <div className="border-t p-3 text-center">
              <button type="button" className="text-sm font-medium text-primary hover:underline" onClick={() => setShown((n) => n + PAGE * 4)}>
                Show more ({filtered.length - shown} left)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
