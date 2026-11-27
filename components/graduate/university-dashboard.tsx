import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import { Briefcase, Building2, CalendarDays, CheckCheck, Megaphone, ShieldCheck, UserX, Users } from "lucide-react";
import { getUniversityDashboard } from "@/lib/university/university-dashboard-service";
import { StatCard, StatGrid } from "@/components/dashboard/stat-card";
import { EmptyState, Panel } from "@/components/dashboard/panel";
import { AnnouncementFeed } from "@/components/dashboard/announcement-feed";
import { Badge } from "@/components/ui/badge";
import { LoadNotice, PageHeader } from "./page-header";

/** The university coordinator's home: approvals first, then the health of each department. */
export async function UniversityDashboard() {
  const result = await getUniversityDashboard();
  if (!result.ok) return <LoadNotice message={result.message} />;

  const { stats, approvals, departments, recentAnnouncements } = result.data;
  const claimRate = stats.totalGraduates ? Math.round((stats.activeGraduates / stats.totalGraduates) * 100) : 0;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Dashboard" title="Overview" description="Approvals waiting on you, and how each department is doing." />

      <StatGrid>
        <StatCard
          icon={CheckCheck}
          label="Posts to approve"
          value={stats.pendingApprovals}
          hint={stats.pendingApprovals ? "From department coordinators" : "All caught up"}
          href="/university/approvals"
          attention={stats.pendingApprovals > 0}
        />
        <StatCard
          icon={Users}
          label="Graduates with accounts"
          value={stats.activeGraduates}
          hint={`${claimRate}% of ${stats.totalGraduates} on record`}
          href="/university/graduates"
        />
        <StatCard
          icon={Building2}
          label="Departments"
          value={stats.activeDepartments}
          hint={
            stats.departmentsWithoutCoordinator
              ? `${stats.departmentsWithoutCoordinator} without a coordinator`
              : "All have a coordinator"
          }
          href="/university/departments"
          attention={stats.departmentsWithoutCoordinator > 0}
        />
        <StatCard
          icon={ShieldCheck}
          label="Claims in review"
          value={stats.pendingClaims}
          hint="Handled by department coordinators"
        />
      </StatGrid>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel title="Waiting for your approval" description="Oldest first" action={{ label: "Open approvals", href: "/university/approvals" }}>
            {approvals.length === 0 ? (
              <EmptyState compact icon={CheckCheck} title="Nothing to review" description="Jobs and announcements from departments will appear here." />
            ) : (
              <ul className="-my-2 divide-y">
                {approvals.map((a) => {
                  const Icon = a.kind === "job" ? Briefcase : Megaphone;
                  return (
                    <li key={`${a.kind}:${a.id}`}>
                      <Link href="/university/approvals" className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                          <Icon className="size-[18px]" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{a.title}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {a.kind === "job" ? "Job posting" : "Announcement"} · {a.departmentName}
                          </p>
                        </div>
                        <span className="hidden text-sm whitespace-nowrap text-muted-foreground sm:block">
                          {formatDistanceToNowStrict(new Date(a.submittedAt), { addSuffix: true })}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Departments" description="Share of each department's graduates who have claimed their account" action={{ label: "Manage", href: "/university/departments" }}>
            {departments.length === 0 ? (
              <EmptyState compact icon={Building2} title="No departments yet" />
            ) : (
              <ul className="-my-2 divide-y">
                {departments.map((d) => {
                  const pct = d.graduates ? Math.round((d.claimed / d.graduates) * 100) : 0;
                  return (
                    <li key={d.id} className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center sm:gap-6">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{d.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <span>{d.graduates} graduates</span>
                          {d.pendingClaims > 0 && <Badge tone="warning" dot>{d.pendingClaims} in review</Badge>}
                          {d.coordinators === 0 && (
                            <Badge tone="danger">
                              <UserX className="size-3" aria-hidden="true" /> No coordinator
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{d.claimed} claimed</span>
                          <span className="font-medium text-foreground tabular-nums">{pct}%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <AnnouncementFeed announcements={recentAnnouncements} href="/university/announcements" title="University announcements" />
          <div className="grid grid-cols-2 gap-3">
            <Link href="/university/events" className="rounded-2xl border bg-white p-4 transition-colors hover:border-primary/30">
              <CalendarDays className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-3 text-2xl font-medium tabular-nums">{stats.upcomingEvents}</p>
              <p className="text-sm text-muted-foreground">Upcoming events</p>
            </Link>
            <Link href="/university/jobs" className="rounded-2xl border bg-white p-4 transition-colors hover:border-primary/30">
              <Briefcase className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-3 text-2xl font-medium tabular-nums">{stats.activeJobs}</p>
              <p className="text-sm text-muted-foreground">Live job posts</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
