import { connection } from "next/server";
import { Reveal } from "@/components/shared/reveal";
import { getGraduateDashboard } from "@/lib/graduate/graduate-dashboard-service";
import { computeProfileCompletion } from "@/lib/profile/profile-completion";
import { EmploymentCard } from "./employment-card";
import { AnnouncementsCard, JobsCard, NotificationsCard } from "./feed-cards";
import { ProfileCompletionCard } from "./profile-completion-card";
import { SurveysCard } from "./surveys-card";

/**
 * The dashboard's content. It is per-person and time-dependent, so it opts out of prerendering with connection()
 * and is rendered inside a <Suspense> boundary by the route (needed with Next.js 16 Cache Components).
 */
export async function GraduateDashboard() {
  await connection();
  const result = await getGraduateDashboard();

  if (!result.ok) {
    return (
      <p role="status" className="rounded-2xl bg-muted p-6 text-body">
        {result.message}
      </p>
    );
  }

  const { profile, surveys, announcements, notifications, jobs } = result.data;
  const now = new Date().getTime();
  const completion = computeProfileCompletion(profile);

  return (
    <div className="space-y-8">
      <Reveal>
        <p className="mb-1 text-sm font-semibold tracking-wide text-primary uppercase">
          {profile.program} · Class of {profile.graduationYear}
        </p>
        <h1 className="text-3xl font-medium tracking-tight md:text-4xl">
          Welcome back, {profile.fullName.split(" ")[0]}
        </h1>
      </Reveal>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <ProfileCompletionCard completion={completion} />
          <EmploymentCard employment={profile.employment} now={now} />
          <SurveysCard surveys={surveys} />
        </div>
        <div className="space-y-6">
          <NotificationsCard notifications={notifications} />
          <AnnouncementsCard announcements={announcements} />
        </div>
      </div>

      <JobsCard jobs={jobs} />
    </div>
  );
}
