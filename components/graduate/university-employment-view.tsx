import { connection } from "next/server"
import { Reveal } from "@/components/shared/reveal"
import { getUniversityEmploymentReports } from "@/lib/university/university-employment-service"
import { LoadNotice, PageHeader } from "./page-header"
import type { EmploymentRecordView } from "@/lib/university/university-employment-service"
import { cn } from "@/lib/utils"
import { formatAgo } from "@/lib/format/relative-time"

function EmploymentRow({ record, index }: { record: EmploymentRecordView; index: number }) {
  const isCurrent = record.isCurrent
  return (
    <Reveal delay={index * 50} className="group">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-white p-5 hover:bg-muted/50 transition-colors">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-medium">{record.graduateName}</p>
            <span className="text-sm text-muted-foreground">({record.studentNumber})</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {record.program} · Class of {record.graduationYear}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {record.employer} · {record.position} · {record.employmentType}
            {record.industry && ` · ${record.industry}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={cn(
            "rounded-full px-3 py-1 text-sm font-medium",
            isCurrent
              ? "bg-primary-soft text-primary-soft-foreground"
              : "bg-muted text-muted-foreground"
          )}>
            {isCurrent ? "Current" : "Previous"}
          </span>
          <span className={cn(
            "rounded-full px-3 py-1 text-xs font-medium",
            record.verification === "VERIFIED"
              ? "bg-green-100 text-green-800"
              : record.verification === "PENDING"
              ? "bg-yellow-100 text-yellow-800"
              : "bg-gray-100 text-gray-800"
          )}>
            {record.verification}
          </span>
          <p className="text-sm text-muted-foreground whitespace-nowrap">
            {formatAgo(record.startDate, Date.now())}
            {record.endedAt && ` – ${formatAgo(record.endedAt, Date.now())}`}
          </p>
        </div>
      </div>
    </Reveal>
  )
}

export async function EmploymentReportsView() {
  await connection()
  const result = await getUniversityEmploymentReports()

  if (!result.ok) {
    return <LoadNotice message={result.message} />
  }

  const records = result.data

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Employment Reports"
        description="All employment records for graduates across the university."
      />
      {records.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No employment records found for the university.
        </p>
      )}
      <ul className="m-0 list-none space-y-3 p-0">
        {records.map((r, i) => (
          <li key={`${r.id}-${i}`}>
            <EmploymentRow record={r} index={i} />
          </li>
        ))}
      </ul>
    </div>
  )
}