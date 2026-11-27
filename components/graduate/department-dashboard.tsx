import { Reveal } from "@/components/shared/reveal";
import { getDepartmentDashboard } from "@/lib/department/department-dashboard-service";
import { StatsCard } from "./stats-card";
import { AnnouncementsCard } from "./feed-cards";
import { RecentClaimsCard } from "./recent-claims-card";

/** The department coordinator dashboard content. */
export async function DepartmentDashboard() {
  const result = await getDepartmentDashboard();

  if (!result.ok) {
    return (
      <p role="status" className="rounded-2xl bg-muted p-6 text-body">
        {result.message}
      </p>
    );
  }

  const { stats, recentAnnouncements } = result.data;

  return (
    <div className="space-y-8">
      <Reveal>
        <h1 className="text-3xl font-medium tracking-tight md:text-4xl">
          Department Dashboard
        </h1>
        <p className="mt-1 text-muted-foreground">
          Overview of your department&apos;s graduates, claims, and surveys.
        </p>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Pending Claims"
          value={stats.pendingClaims}
          description="Claims awaiting review"
        />
        <StatsCard
          label="Active Graduates"
          value={stats.activeGraduates}
          description="Claimed and verified accounts"
        />
        <StatsCard
          label="Survey Response Rate"
          value={`${stats.responseRate}%`}
          description={`${stats.submittedSurveys} of ${stats.totalSurveys} submitted`}
        />
        <StatsCard
          label="Total Surveys"
          value={stats.totalSurveys}
          description="Assigned this period"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6 min-w-0">
          <RecentClaimsCard departmentId={""} />
        </div>
        <div className="space-y-6">
          <AnnouncementsCard announcements={recentAnnouncements} />
        </div>
      </div>
    </div>
  );
}