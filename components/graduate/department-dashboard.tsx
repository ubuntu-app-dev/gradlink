import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import { ArrowRight, ClipboardCheck, ClipboardList, Hourglass, ShieldCheck, Users } from "lucide-react";
import { getDepartmentDashboard } from "@/lib/department/department-dashboard-service";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";
import { EmptyState, Meter, Panel } from "@/components/dashboard/panel";
import { AnnouncementFeed } from "@/components/dashboard/announcement-feed";
import { LoadNotice, PageHeader } from "./page-header";

/** The department coordinator's home: what needs them first, then how the department is doing. */
export async function DepartmentDashboard() {
  const result = await getDepartmentDashboard();
  if (!result.ok) return <LoadNotice message={result.message} />;

  const { stats, waitingClaims, recentAnnouncements } = result.data;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Dashboard" title="Overview" description="What needs your attention, and how your graduates are doing." />

      <StatGrid>
        <StatCard
          icon={ShieldCheck}
          label="Claims to review"
          value={stats.pendingClaims}
          hint={stats.pendingClaims ? "Graduates waiting to sign in" : "All caught up"}
          href="/department/claims"
          attention={stats.pendingClaims > 0}
        />
        <StatCard
          icon={Users}
          label="Active graduates"
          value={stats.activeGraduates}
          hint={`of ${stats.totalGraduates} on record`}
          href="/department/graduates"
        />
        <StatCard
          icon={ClipboardList}
          label="Survey response"
          value={`${stats.responseRate}%`}
          hint={`${stats.submittedSurveys} of ${stats.totalSurveys} submitted`}
          href="/department/surveys"
        />
        <StatCard
          icon={Hourglass}
          label="Posts in review"
          value={stats.postsAwaitingApproval}
          hint={stats.postsRejected ? `${stats.postsRejected} sent back to you` : "Awaiting university approval"}
          href="/department/jobs"
          attention={stats.postsRejected > 0}
        />
      </StatGrid>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel
            title="Claims waiting for you"
            description="Oldest first. Each graduate can sign in once you approve."
            action={{ label: "Review all", href: "/department/claims" }}
          >
            {waitingClaims.length === 0 ? (
              <EmptyState compact icon={ClipboardCheck} title="All caught up" description="New registrations from your graduates will appear here." />
            ) : (
              <ul className="-my-2 divide-y">
                {waitingClaims.map((c) => (
                  <li key={c.id} className="flex items-center gap-4 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary" aria-hidden="true">
                      {c.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.fullName}</p>
                      <p className="truncate text-sm text-muted-foreground">{c.program} · Class of {c.graduationYear}</p>
                    </div>
                    <span className="hidden text-sm whitespace-nowrap text-muted-foreground sm:block">
                      {formatDistanceToNowStrict(new Date(c.submittedAt), { addSuffix: true })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Survey progress" description="Tracer surveys assigned to your graduates" action={{ label: "Details", href: "/department/surveys" }}>
            <div className="space-y-4">
              <Meter label="Submitted" value={stats.submittedSurveys} total={stats.totalSurveys} />
              <Meter label="Graduates with an active account" value={stats.activeGraduates} total={stats.totalGraduates} tone="soft" />
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <AnnouncementFeed announcements={recentAnnouncements} href="/department/announcements" />
          <Link
            href="/department/jobs"
            className="group flex items-center justify-between rounded-2xl bg-ink p-5 text-ink-foreground transition-colors hover:bg-ink/90"
            data-tone="dark"
          >
            <span>
              <span className="block font-medium">Post a job opportunity</span>
              <span className="block text-sm text-silver">Reviewed by the university before graduates see it</span>
            </span>
            <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
