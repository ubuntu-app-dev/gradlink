import { Briefcase, ClipboardList, Percent, ShieldCheck, Users } from "lucide-react";
import type { DepartmentAnalyticsData } from "@/lib/department/department-analytics-service";
import type { UniversityAnalyticsData } from "@/lib/university/university-analytics-service";
import { IndustryBarChart } from "@/components/graduate/industry-bar-chart";
import { Breakdown } from "./breakdown";
import { Panel } from "./panel";
import { StatCard, StatGrid } from "./stat-card";

type Data = DepartmentAnalyticsData & Partial<Pick<UniversityAnalyticsData, "departments" | "events" | "jobPostings">>;

/** The analytics page for either portal. University-only sections appear when their data is present. */
export function AnalyticsBody({ data }: { data: Data }) {
  const { graduates, employment, surveys, claims } = data;
  const inReview = Math.max(graduates.total - graduates.claimed - graduates.unclaimed, 0);
  const verified = Math.round((employment.totalRecords * employment.verifiedRate) / 100);

  return (
    <div className="space-y-6">
      <StatGrid>
        <StatCard icon={Users} label="Graduates on record" value={graduates.total} hint={`${graduates.claimed} with an account`} />
        <StatCard icon={Percent} label="Account claim rate" value={`${graduates.claimedRate}%`} hint="Records claimed by their graduate" />
        <StatCard icon={ClipboardList} label="Survey response" value={`${surveys.responseRate}%`} hint={`${surveys.submitted} of ${surveys.totalAssignments} submitted`} />
        <StatCard icon={Briefcase} label="Employment records" value={employment.totalRecords} hint={`${employment.verifiedRate}% verified`} />
      </StatGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Graduate accounts" description="Whether each graduate record has been claimed">
          <Breakdown
            parts={[
              { label: "Claimed", value: graduates.claimed },
              { label: "In review", value: inReview },
              { label: "Not claimed yet", value: graduates.unclaimed },
            ]}
            emptyLabel="No graduate records yet."
          />
        </Panel>

        <Panel title="Tracer surveys" description="All assigned surveys by progress">
          <Breakdown
            parts={[
              { label: "Submitted", value: surveys.submitted },
              { label: "In progress", value: surveys.inProgress },
              { label: "Not started", value: surveys.notStarted },
            ]}
            emptyLabel="No surveys assigned yet."
          />
        </Panel>

        <Panel title="Employment records" description="How the records on file were confirmed">
          <Breakdown
            parts={[
              { label: "Verified", value: verified },
              { label: "Self-reported", value: employment.totalRecords - verified },
            ]}
            emptyLabel="No employment records yet."
          />
        </Panel>

        <Panel title="Account claims" description="Decisions on graduates' registrations">
          <Breakdown
            parts={[
              { label: "Approved", value: claims.approved },
              { label: "Waiting", value: claims.pending },
              { label: "Rejected", value: claims.rejected },
            ]}
            emptyLabel="No registrations yet."
          />
        </Panel>

        {data.jobPostings && (
          <Panel title="Job postings">
            <Breakdown
              parts={[
                { label: "Live", value: data.jobPostings.active },
                { label: "Archived", value: data.jobPostings.total - data.jobPostings.active },
              ]}
              emptyLabel="No job postings yet."
            />
          </Panel>
        )}

        {data.events && (
          <Panel title="Alumni events">
            <Breakdown
              parts={[
                { label: "Upcoming", value: data.events.upcoming },
                { label: "Past", value: data.events.past },
              ]}
              emptyLabel="No events yet."
            />
          </Panel>
        )}
      </div>

      <Panel title="Where graduates work" description="Industry of each current employment record">
        <IndustryBarChart data={employment.topIndustries} />
      </Panel>

      {data.departments && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4" aria-hidden="true" />
          Covers {data.departments.active} active {data.departments.active === 1 ? "department" : "departments"}
          {data.departments.total > data.departments.active && ` (${data.departments.total - data.departments.active} inactive)`}.
        </p>
      )}
    </div>
  );
}
