import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { shortDate } from "@/lib/format/relative-time";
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

  const notArchived = { archivedAt: null };
  const [
    department,
    pendingClaimsCount,
    activeGraduatesCount,
    totalGraduatesCount,
    submittedSurveysCount,
    totalSurveysCount,
    pendingJobs,
    pendingAnnouncements,
    rejectedJobs,
    rejectedAnnouncements,
    waitingClaims,
    recentAnnouncements,
  ] = await Promise.all([
    prisma.department.findUnique({ where: { id: departmentId }, select: { name: true } }),
    prisma.claimReview.count({ where: { graduate: { departmentId }, status: "PENDING" } }),
    prisma.graduate.count({ where: { departmentId, claimStatus: "CLAIMED", user: { status: "ACTIVE" } } }),
    prisma.graduate.count({ where: { departmentId } }),
    prisma.surveyAssignment.count({ where: { graduate: { departmentId }, status: "SUBMITTED" } }),
    prisma.surveyAssignment.count({ where: { graduate: { departmentId } } }),
    prisma.jobPosting.count({ where: { departmentId, approvalStatus: "PENDING" } }),
    prisma.announcement.count({ where: { departmentId, scope: "DEPARTMENT", approvalStatus: "PENDING", ...notArchived } }),
    prisma.jobPosting.count({ where: { departmentId, approvalStatus: "REJECTED" } }),
    prisma.announcement.count({ where: { departmentId, scope: "DEPARTMENT", approvalStatus: "REJECTED", ...notArchived } }),
    prisma.claimReview.findMany({
      where: { graduate: { departmentId }, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 5,
      select: {
        id: true,
        createdAt: true,
        graduate: { select: { firstName: true, lastName: true, graduationYear: true, program: { select: { name: true } } } },
      },
    }),
    // What graduates of this department currently see.
    prisma.announcement.findMany({
      where: {
        approvalStatus: "APPROVED",
        publishedAt: { lte: new Date() },
        ...notArchived,
        OR: [{ scope: "UNIVERSITY" }, { scope: "DEPARTMENT", departmentId }],
      },
      orderBy: { publishedAt: "desc" },
      take: 4,
    }),
  ]);

  return {
    departmentName: department?.name ?? "Your department",
    stats: {
      pendingClaims: pendingClaimsCount,
      activeGraduates: activeGraduatesCount,
      totalGraduates: totalGraduatesCount,
      submittedSurveys: submittedSurveysCount,
      totalSurveys: totalSurveysCount,
      responseRate: totalSurveysCount > 0 ? Math.round((submittedSurveysCount / totalSurveysCount) * 100) : 0,
      postsAwaitingApproval: pendingJobs + pendingAnnouncements,
      postsRejected: rejectedJobs + rejectedAnnouncements,
    },
    waitingClaims: waitingClaims.map((c) => ({
      id: c.id,
      fullName: `${c.graduate.firstName} ${c.graduate.lastName}`,
      program: c.graduate.program.name,
      graduationYear: c.graduate.graduationYear,
      submittedAt: c.createdAt.toISOString(),
    })),
    recentAnnouncements: recentAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      source: a.scope === "UNIVERSITY" ? "University" : "Department",
      dateLabel: a.publishedAt ? shortDate(a.publishedAt) : "Draft",
      excerpt: a.body.length > 160 ? `${a.body.slice(0, 157)}…` : a.body,
    })),
  };
}

export const getDepartmentDashboard = () => load(getDashboardData);