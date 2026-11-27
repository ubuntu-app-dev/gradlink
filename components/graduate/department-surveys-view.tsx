import { getDepartmentSurveys } from "@/lib/department/department-surveys-service"
import { parseQuery, surveyQuerySchema, type SearchParams } from "@/lib/coordinator/list-query"
import { Breakdown } from "@/components/dashboard/breakdown"
import { Panel } from "@/components/dashboard/panel"
import { SurveyAssignments } from "@/components/dashboard/survey-assignments"
import { LoadNotice, PageHeader } from "./page-header"

export async function SurveysManagementView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const result = await getDepartmentSurveys(parseQuery(surveyQuerySchema, await searchParams))
  const header = (
    <PageHeader eyebrow="Tracer surveys" title="Survey progress" description="Who has answered the tracer surveys assigned to your graduates." />
  )
  if (!result.ok) return <>{header}<LoadNotice message={result.message} /></>

  const { stats, ...page } = result.data
  const rate = stats.total ? Math.round((stats.submitted / stats.total) * 100) : 0

  return (
    <>
      {header}
      <div className="space-y-6">
        <Panel title={`${rate}% submitted`} description={`${stats.submitted} of ${stats.total} assigned surveys`}>
          <Breakdown
            parts={[
              { label: "Submitted", value: stats.submitted },
              { label: "In progress", value: stats.inProgress },
              { label: "Not started", value: stats.notStarted },
              { label: "Closed unanswered", value: stats.closed },
            ]}
            emptyLabel="No surveys assigned yet."
          />
        </Panel>
        <SurveyAssignments data={page} stats={stats} />
      </div>
    </>
  )
}
