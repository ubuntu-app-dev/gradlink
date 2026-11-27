import { connection } from "next/server"
import { Reveal } from "@/components/shared/reveal"
import { getDepartmentSurveys, getDepartmentSurveysStats } from "@/lib/department/department-surveys-service"
import { LoadNotice, PageHeader } from "./page-header"
import { StatsCard } from "./stats-card"
import type { DepartmentSurveyAssignment } from "@/lib/department/department-surveys-service"
import { cn } from "@/lib/utils"
import Link from "next/link"

const chip: Record<DepartmentSurveyAssignment["status"], string> = {
  "Not Started": "border text-body",
  "In Progress": "bg-primary-soft text-primary-soft-foreground",
  Submitted: "bg-primary text-primary-foreground",
  Closed: "border border-dashed text-muted-foreground",
}

function SurveyRow({ assignment, index }: { assignment: DepartmentSurveyAssignment; index: number }) {
  return (
    <Reveal delay={index * 50} className="group">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-white p-5 hover:bg-muted/50 transition-colors">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{assignment.surveyTitle}</p>
          <p className="text-sm text-muted-foreground">
            {assignment.graduateName} · {assignment.studentNumber} · {assignment.program} · Class of {assignment.graduationYear}
          </p>
          {assignment.status === "In Progress" && assignment.progress != null && (
            <div className="mt-2 h-1.5 w-full max-w-60 rounded-full bg-muted" role="progressbar" aria-label={`${assignment.surveyTitle} progress`} aria-valuenow={assignment.progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full origin-left scale-x-0 rounded-full bg-primary transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none" style={{ width: `${assignment.progress}%`, transitionDelay: "300ms" }} />
            </div>
          )}
        </div>
        <span className={cn("rounded-full px-3 py-1 text-sm font-medium", chip[assignment.status])}>
          {assignment.status}
        </span>
        <p className="text-sm text-muted-foreground whitespace-nowrap">{assignment.dueLabel}</p>
      </div>
    </Reveal>
  )
}

function StatsGrid({ stats }: { stats: { total: number; notStarted: number; inProgress: number; submitted: number; closed: number } }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-8">
      <StatsCard label="Total" value={stats.total} description="Survey assignments" />
      <StatsCard label="Not Started" value={stats.notStarted} description="Surveys not yet started" />
      <StatsCard label="In Progress" value={stats.inProgress} description="Surveys in progress" />
      <StatsCard label="Submitted" value={stats.submitted} description="Surveys submitted" />
      <StatsCard label="Closed" value={stats.closed} description="Surveys closed" />
    </div>
  )
}

export async function SurveysManagementView() {
  await connection()
  const [surveysResult, statsResult] = await Promise.all([
    getDepartmentSurveys(),
    getDepartmentSurveysStats(),
  ])

  if (!surveysResult.ok) {
    return <LoadNotice message={surveysResult.message} />
  }
  if (!statsResult.ok) {
    return <LoadNotice message={statsResult.message} />
  }

  const surveys = surveysResult.data
  const stats = statsResult.data

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Tracer Surveys"
        description="Track survey completion for graduates in your department."
      />
      <StatsGrid stats={stats} />
      {surveys.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No survey assignments found for your department.
        </p>
      )}
      <ul className="m-0 list-none space-y-3 p-0">
        {surveys.map((s, i) => (
          <li key={`${s.id}-${i}`}>
            <SurveyRow assignment={s} index={i} />
          </li>
        ))}
      </ul>
    </div>
  )
}