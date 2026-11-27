import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { getUniversityDashboard } from "@/lib/university/university-dashboard-service";
import { StatsCard } from "./stats-card";
import { AnnouncementsCard } from "./feed-cards";

/** The university coordinator dashboard content. */
export async function UniversityDashboard() {
  const result = await getUniversityDashboard();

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
          University Dashboard
        </h1>
        <p className="mt-1 text-muted-foreground">
          Overview of the university&apos;s graduates, departments, and activities.
        </p>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Total Departments"
          value={stats.totalDepartments}
          description={`${stats.activeDepartments} active`}
        />
        <StatsCard
          label="Total Graduates"
          value={stats.totalGraduates}
          description={`${stats.activeGraduates} with accounts`}
        />
        <StatsCard
          label="Pending Claims"
          value={stats.pendingClaims}
          description="Awaiting review"
        />
        <StatsCard
          label="University Events"
          value={stats.totalEvents}
          description="All alumni events"
        />
      </div>

      {stats.pendingApprovals > 0 && (
        <Link
          href="/university/approvals"
          className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 transition-colors hover:bg-amber-100"
        >
          <span>
            <strong>{stats.pendingApprovals}</strong> department {stats.pendingApprovals === 1 ? "post is" : "posts are"} waiting for your approval.
          </span>
          <span className="font-medium">Review →</span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Job Postings"
          value={stats.totalJobPostings}
          description="Active and archived"
        />
        <StatsCard
          label="Announcements"
          value={stats.totalAnnouncements}
          description="University-wide"
        />
      </div>

      <div className="space-y-6">
        <AnnouncementsCard
          announcements={recentAnnouncements.map(a => ({
            ...a,
            source: "University" as "University" | "Department",
          }))}
        />
      </div>
    </div>
  );
}