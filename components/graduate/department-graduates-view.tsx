import { connection } from "next/server"
import { Reveal } from "@/components/shared/reveal"
import { getDepartmentGraduates } from "@/lib/department/department-graduates-service"
import { LoadNotice, PageHeader } from "./page-header"
import type { GraduateProfile } from "@/types/graduate"
import { cn } from "@/lib/utils"
import Link from "next/link"

function GraduateRow({ graduate, index }: { graduate: GraduateProfile; index: number }) {
  return (
    <Reveal delay={index * 50} className="group">
      <Link
        href={`/department/graduates/${graduate.fullName.replace(/\s+/g, '-').toLowerCase()}`}
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-white p-5 hover:bg-muted/50 transition-colors"
      >
        <div className="min-w-0 flex-1">
          <p className="font-medium">{graduate.fullName}</p>
          <p className="text-sm text-muted-foreground">
            {graduate.program} · Class of {graduate.graduationYear}
          </p>
        </div>
        <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary-soft-foreground">
          {graduate.employment?.status ?? "Unknown"}
        </span>
      </Link>
    </Reveal>
  )
}

export async function GraduatesView() {
  await connection()
  const result = await getDepartmentGraduates()

  if (!result.ok) {
    return <LoadNotice message={result.message} />
  }

  const graduates = result.data

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Graduates"
        description="All graduates in your department. Click a row to view details."
      />
      {graduates.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No graduates found in your department.
        </p>
      )}
      <ul className="m-0 list-none space-y-3 p-0">
        {graduates.map((g, i) => (
          <li key={`${g.fullName}-${i}`}>
            <GraduateRow graduate={g} index={i} />
          </li>
        ))}
      </ul>
    </div>
  )
}