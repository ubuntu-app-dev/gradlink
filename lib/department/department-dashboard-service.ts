import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { DepartmentDashboardData } from "@/types/graduate";

export type DashboardResult =
  | { ok: true; data: DepartmentDashboardData }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load this right now. Please try again in a moment.";

async function load<T extends DepartmentDashboardData>(
  fn: (me: CoordinatorSession) => Promise<T>,
): Promise<DashboardResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

async function getDashboardData(me: CoordinatorSession): Promise<DepartmentDashboardData> {
  const departmentId = me.departmentId;
  if (!departmentId) {
    throw new Error("Department ID not found for coordinator");
  }

  const [
    pendingClaimsCount,
    activeGraduatesCount,
    submittedSurveysCount,
    totalSurveysCount,
    recentAnnouncements,
  ] = await Promise.all([
    // Pending claims for this department
    prisma.claimReview.count({
      where: {
        graduate: { departmentId },
        status: "PENDING",
      },
    }),
    // Active graduates in this department
    prisma.graduate.count({
      where: {
        departmentId,
        claimStatus: "CLAIMED",
        user: { status: "ACTIVE" },
      },
    }),
    // Submitted surveys this period
    prisma.surveyAssignment.count({
      where: {
        graduate: { departmentId },
        status: "SUBMITTED",
      },
    }),
    // Total surveys assigned this period
    prisma.surveyAssignment.count({
      where: {
        graduate: { departmentId },
      },
    }),
    // Recent announcements for this department
    prisma.announcement.findMany({
      where: {
        OR: [
          { scope: "UNIVERSITY" },
          { scope: "DEPARTMENT", departmentId },
        ],
      },
      orderBy: { publishedAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    stats: {
      pendingClaims: pendingClaimsCount,
      activeGraduates: activeGraduatesCount,
      submittedSurveys: submittedSurveysCount,
      totalSurveys: totalSurveysCount,
      responseRate:
        totalSurveysCount > 0
          ? Math.round((submittedSurveysCount / totalSurveysCount) * 100)
          : 0,
    },
    recentAnnouncements: recentAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      source: a.scope === "UNIVERSITY" ? "University" : "Department",
      dateLabel: a.publishedAt ? a.publishedAt.toISOString().split("T")[0] : "Draft",
      excerpt: a.body.length > 160 ? `${a.body.slice(0, 157)}…` : a.body,
    })),
  };
}

export const getDepartmentDashboard = () => load(getDashboardData);