import "server-only";
import { requireUniversityCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type UniversityAnalyticsData = {
  departments: {
    total: number;
    active: number;
  };
  graduates: {
    total: number;
    claimed: number;
    unclaimed: number;
    claimedRate: number;
  };
  employment: {
    totalRecords: number;
    currentEmployed: number;
    verifiedRate: number;
    topIndustries: { industry: string; count: number }[];
  };
  surveys: {
    totalAssignments: number;
    submitted: number;
    inProgress: number;
    notStarted: number;
    responseRate: number;
  };
  claims: {
    pending: number;
    approved: number;
    rejected: number;
  };
  events: {
    total: number;
    upcoming: number;
    past: number;
  };
  jobPostings: {
    total: number;
    active: number;
  };
};

export type UniversityAnalyticsResult =
  | { ok: true; data: UniversityAnalyticsData }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the analytics. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<UniversityAnalyticsData>): Promise<UniversityAnalyticsResult> {
  const me = await requireUniversityCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[university] load analytics failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get analytics data for the university coordinator. */
export async function getUniversityAnalytics(): Promise<UniversityAnalyticsResult> {
  return load(async () => {
    // Departments stats
    const [totalDepartments, activeDepartments] = await Promise.all([
      prisma.department.count(),
      prisma.department.count({ where: { active: true } }),
    ]);

    // Graduates stats
    const [totalGraduates, claimedGraduates, unclaimedGraduates] = await Promise.all([
      prisma.graduate.count(),
      prisma.graduate.count({ where: { claimStatus: "CLAIMED" } }),
      prisma.graduate.count({ where: { claimStatus: "UNCLAIMED" } }),
    ]);

    // Employment stats
    const [totalEmployment, currentEmployed, verifiedRecords, industryStats] = await Promise.all([
      prisma.employmentRecord.count(),
      prisma.employmentRecord.count({ where: { isCurrent: true } }),
      prisma.employmentRecord.count({ where: { verification: "VERIFIED" } }),
      prisma.employmentRecord.groupBy({
        by: ["industry"],
        where: { industry: { not: null } },
        _count: { industry: true },
        orderBy: { _count: { industry: "desc" } },
        take: 5,
      }),
    ]);

    // Surveys stats
    const [totalSurveys, submittedSurveys, inProgressSurveys] = await Promise.all([
      prisma.surveyAssignment.count(),
      prisma.surveyAssignment.count({ where: { status: "SUBMITTED" } }),
      prisma.surveyAssignment.count({ where: { status: "IN_PROGRESS" } }),
    ]);

    const notStartedSurveys = totalSurveys - submittedSurveys - inProgressSurveys;

    // Claims stats
    const [pendingClaims, approvedClaims, rejectedClaims] = await Promise.all([
      prisma.claimReview.count({ where: { status: "PENDING" } }),
      prisma.claimReview.count({ where: { status: "APPROVED" } }),
      prisma.claimReview.count({ where: { status: "REJECTED" } }),
    ]);

    // Events stats
    const [totalEvents, upcomingEvents, pastEvents] = await Promise.all([
      prisma.alumniEvent.count(),
      prisma.alumniEvent.count({ where: { startsAt: { gte: new Date() } } }),
      prisma.alumniEvent.count({ where: { startsAt: { lt: new Date() } } }),
    ]);

    // Job postings stats
    const [totalJobPostings, activeJobPostings] = await Promise.all([
      prisma.jobPosting.count(),
      prisma.jobPosting.count({ where: { active: true } }),
    ]);

    return {
      departments: {
        total: totalDepartments,
        active: activeDepartments,
      },
      graduates: {
        total: totalGraduates,
        claimed: claimedGraduates,
        unclaimed: unclaimedGraduates,
        claimedRate: totalGraduates > 0 ? Math.round((claimedGraduates / totalGraduates) * 100) : 0,
      },
      employment: {
        totalRecords: totalEmployment,
        currentEmployed,
        verifiedRate: totalEmployment > 0 ? Math.round((verifiedRecords / totalEmployment) * 100) : 0,
        topIndustries: industryStats.map((s) => ({
          industry: s.industry ?? "Unknown",
          count: s._count.industry,
        })),
      },
      surveys: {
        totalAssignments: totalSurveys,
        submitted: submittedSurveys,
        inProgress: inProgressSurveys,
        notStarted: notStartedSurveys,
        responseRate: totalSurveys > 0 ? Math.round((submittedSurveys / totalSurveys) * 100) : 0,
      },
      claims: {
        pending: pendingClaims,
        approved: approvedClaims,
        rejected: rejectedClaims,
      },
      events: {
        total: totalEvents,
        upcoming: upcomingEvents,
        past: pastEvents,
      },
      jobPostings: {
        total: totalJobPostings,
        active: activeJobPostings,
      },
    };
  });
}