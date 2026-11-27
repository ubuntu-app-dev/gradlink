import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type DepartmentAnalyticsData = {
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
};

export type AnalyticsResult =
  | { ok: true; data: DepartmentAnalyticsData }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the analytics. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<DepartmentAnalyticsData>): Promise<AnalyticsResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load analytics failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get analytics data for the signed-in department coordinator's department. */
export async function getDepartmentAnalytics(): Promise<AnalyticsResult> {
  return load(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return {
        graduates: { total: 0, claimed: 0, unclaimed: 0, claimedRate: 0 },
        employment: { totalRecords: 0, currentEmployed: 0, verifiedRate: 0, topIndustries: [] },
        surveys: { totalAssignments: 0, submitted: 0, inProgress: 0, notStarted: 0, responseRate: 0 },
        claims: { pending: 0, approved: 0, rejected: 0 },
      };
    }

    // Graduates stats
    const [totalGraduates, claimedGraduates, unclaimedGraduates] = await Promise.all([
      prisma.graduate.count({ where: { departmentId } }),
      prisma.graduate.count({ where: { departmentId, claimStatus: "CLAIMED" } }),
      prisma.graduate.count({ where: { departmentId, claimStatus: "UNCLAIMED" } }),
    ]);

    // Employment stats
    const [totalEmployment, currentEmployed, verifiedRecords, industryStats] = await Promise.all([
      prisma.employmentRecord.count({ where: { graduate: { departmentId } } }),
      prisma.employmentRecord.count({ where: { graduate: { departmentId }, isCurrent: true } }),
      prisma.employmentRecord.count({ where: { graduate: { departmentId }, verification: "VERIFIED" } }),
      prisma.employmentRecord.groupBy({
        by: ["industry"],
        where: { graduate: { departmentId }, industry: { not: null } },
        _count: { industry: true },
        orderBy: { _count: { industry: "desc" } },
        take: 5,
      }),
    ]);

    // Surveys stats
    const [totalSurveys, submittedSurveys, inProgressSurveys] = await Promise.all([
      prisma.surveyAssignment.count({ where: { graduate: { departmentId } } }),
      prisma.surveyAssignment.count({ where: { graduate: { departmentId }, status: "SUBMITTED" } }),
      prisma.surveyAssignment.count({ where: { graduate: { departmentId }, status: "IN_PROGRESS" } }),
    ]);

    const notStartedSurveys = totalSurveys - submittedSurveys - inProgressSurveys;

    // Claims stats
    const [pendingClaims, approvedClaims, rejectedClaims] = await Promise.all([
      prisma.claimReview.count({ where: { graduate: { departmentId }, status: "PENDING" } }),
      prisma.claimReview.count({ where: { graduate: { departmentId }, status: "APPROVED" } }),
      prisma.claimReview.count({ where: { graduate: { departmentId }, status: "REJECTED" } }),
    ]);

    return {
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
    };
  });
}