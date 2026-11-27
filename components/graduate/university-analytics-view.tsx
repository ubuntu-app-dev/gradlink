import { getUniversityAnalytics } from "@/lib/university/university-analytics-service"
import { LoadNotice, PageHeader } from "./page-header"
import { StatsCard } from "./stats-card"
import { cn } from "@/lib/utils"
import { IndustryBarChart } from "./industry-bar-chart"

function AnalyticsSection({ title, children, icon }: { title: string; children: React.ReactNode; icon?: string }) {
  return (
    <section className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        {icon && <span className="text-lg">{icon}</span>}
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <div className="rounded-2xl border bg-white p-5">
        {children}
      </div>
    </section>
  )
}

function ProgressBar({ value, label, color = "primary" }: { value: number; label: string; color?: string }) {
  const colors: Record<string, string> = {
    primary: "bg-primary",
    green: "bg-green-500",
    blue: "bg-blue-500",
    orange: "bg-orange-500",
    gray: "bg-gray-400",
  };
  return (
    <div className="mb-4">
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", colors[color])}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

export async function AnalyticsView() {
  const result = await getUniversityAnalytics()

  if (!result.ok) {
    return <LoadNotice message={result.message} />
  }

  const data = result.data

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="University Analytics"
        description="Overview of university-wide graduates, departments, employment, surveys, claims, events, and job postings."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatsCard label="Total Departments" value={data.departments.total} description={`${data.departments.active} active`} />
        <StatsCard label="Total Graduates" value={data.graduates.total} description={`${data.graduates.claimed} claimed`} />
        <StatsCard label="Claim Rate" value={`${data.graduates.claimedRate}%`} description="Percentage of graduates claimed" />
        <StatsCard label="Pending Claims" value={data.claims.pending} description="Claims awaiting review" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        <AnalyticsSection title="Departments" icon="🏫">
          <div className="space-y-4">
            <ProgressBar
              value={data.departments.total > 0 ? Math.round((data.departments.active / data.departments.total) * 100) : 0}
              label="Active"
              color="primary"
            />
            <ProgressBar
              value={data.departments.total > 0 ? Math.round(((data.departments.total - data.departments.active) / data.departments.total) * 100) : 0}
              label="Inactive"
              color="gray"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Active: {data.departments.active}</span>
            <span>Inactive: {data.departments.total - data.departments.active}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Graduates" icon="👥">
          <div className="space-y-4">
            <ProgressBar value={data.graduates.claimedRate} label="Claimed" color="primary" />
            <ProgressBar value={100 - data.graduates.claimedRate} label="Unclaimed" color="gray" />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Claimed: {data.graduates.claimed}</span>
            <span>Unclaimed: {data.graduates.unclaimed}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Employment" icon="💼">
          <div className="space-y-4">
            <ProgressBar
              value={data.employment.totalRecords > 0
                ? Math.round((data.employment.currentEmployed / data.employment.totalRecords) * 100)
                : 0}
              label="Currently Employed"
              color="green"
            />
            <ProgressBar value={data.employment.verifiedRate} label="Verified Records" color="blue" />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Total Records: {data.employment.totalRecords}</span>
            <span>Verified: {Math.round(data.employment.totalRecords * data.employment.verifiedRate / 100)}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Surveys" icon="📋">
          <div className="space-y-4">
            <ProgressBar value={data.surveys.responseRate} label="Response Rate" color="primary" />
            <ProgressBar
              value={data.surveys.totalAssignments > 0
                ? Math.round((data.surveys.inProgress / data.surveys.totalAssignments) * 100)
                : 0}
              label="In Progress"
              color="orange"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Submitted: {data.surveys.submitted}</span>
            <span>Not Started: {data.surveys.notStarted}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Claims" icon="📄">
          <div className="space-y-4">
            <ProgressBar
              value={data.claims.pending + data.claims.approved + data.claims.rejected > 0
                ? Math.round((data.claims.approved / (data.claims.pending + data.claims.approved + data.claims.rejected)) * 100)
                : 0}
              label="Approved"
              color="green"
            />
            <ProgressBar
              value={data.claims.pending + data.claims.approved + data.claims.rejected > 0
                ? Math.round((data.claims.pending / (data.claims.pending + data.claims.approved + data.claims.rejected)) * 100)
                : 0}
              label="Pending"
              color="orange"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Approved: {data.claims.approved}</span>
            <span>Rejected: {data.claims.rejected}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Events" icon="🎉">
          <div className="space-y-4">
            <ProgressBar
              value={data.events.total > 0 ? Math.round((data.events.upcoming / data.events.total) * 100) : 0}
              label="Upcoming"
              color="blue"
            />
            <ProgressBar
              value={data.events.total > 0 ? Math.round((data.events.past / data.events.total) * 100) : 0}
              label="Past"
              color="gray"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Upcoming: {data.events.upcoming}</span>
            <span>Past: {data.events.past}</span>
          </div>
        </AnalyticsSection>

        <AnalyticsSection title="Job Postings" icon="💼">
          <div className="space-y-4">
            <ProgressBar
              value={data.jobPostings.total > 0 ? Math.round((data.jobPostings.active / data.jobPostings.total) * 100) : 0}
              label="Active"
              color="green"
            />
            <ProgressBar
              value={data.jobPostings.total > 0 ? Math.round(((data.jobPostings.total - data.jobPostings.active) / data.jobPostings.total) * 100) : 0}
              label="Archived"
              color="gray"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Active: {data.jobPostings.active}</span>
            <span>Archived: {data.jobPostings.total - data.jobPostings.active}</span>
          </div>
        </AnalyticsSection>
      </div>

      <AnalyticsSection title="Top Industries" icon="🏢">
        <IndustryBarChart data={data.employment.topIndustries} />
      </AnalyticsSection>
    </div>
  )
}