import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { shortDate } from "@/lib/format/relative-time";
import type { Announcement } from "@/types/graduate";

export type UniversityDashboardStats = {
  totalDepartments: number;
  activeDepartments: number;
  totalGraduates: number;
  activeGraduates: number;
  pendingClaims: number;
  upcomingEvents: number;
  activeJobs: number;
  /** Department jobs and announcements waiting for the university coordinator. */
  pendingApprovals: number;
  /** Active departments with no active coordinator: nobody can approve their graduates' claims. */
  departmentsWithoutCoordinator: number;
};

export type DepartmentSummary = {
  id: string;
  name: string;
  graduates: number;
  claimed: number;
  pendingClaims: number;
  coordinators: number;
};

export type ApprovalPreview = { id: string; kind: "job" | "announcement"; title: string; departmentName: string; submittedAt: string };

export type UniversityDashboardData = {
  stats: UniversityDashboardStats;
  approvals: ApprovalPreview[];
  departments: DepartmentSummary[];
  recentAnnouncements: Announcement[];
};

export type DashboardResult =
  | { ok: true; data: UniversityDashboardData }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load this right now. Please try again in a moment.";

async function getDashboardData(): Promise<UniversityDashboardData> {
  const now = new Date();
  const pendingJobWhere = { departmentId: { not: null }, approvalStatus: "PENDING" as const };
  const pendingAnnWhere = { scope: "DEPARTMENT" as const, approvalStatus: "PENDING" as const, archivedAt: null };

  const [
    totalDepartments,
    activeDepartments,
    totalGraduates,
    activeGraduates,
    pendingClaims,
    upcomingEvents,
    activeJobs,
    pendingJobs,
    pendingAnns,
    departments,
    claimedByDept,
    pendingByDept,
    recentAnnouncements,
  ] = await Promise.all([
    prisma.department.count(),
    prisma.department.count({ where: { active: true } }),
    prisma.graduate.count(),
    prisma.graduate.count({ where: { claimStatus: "CLAIMED", user: { status: "ACTIVE" } } }),
    prisma.claimReview.count({ where: { status: "PENDING" } }),
    prisma.alumniEvent.count({ where: { startsAt: { gte: now } } }),
    prisma.jobPosting.count({ where: { active: true, approvalStatus: "APPROVED" } }),
    prisma.jobPosting.findMany({
      where: pendingJobWhere,
      orderBy: { updatedAt: "asc" },
      take: 4,
      select: { id: true, title: true, updatedAt: true, department: { select: { name: true } } },
    }),
    prisma.announcement.findMany({
      where: pendingAnnWhere,
      orderBy: { updatedAt: "asc" },
      take: 4,
      select: { id: true, title: true, updatedAt: true, department: { select: { name: true } } },
    }),
    prisma.department.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            graduates: true,
            coordinators: { where: { role: "DEPARTMENT_COORDINATOR", status: "ACTIVE" } },
          },
        },
      },
    }),
    prisma.graduate.groupBy({ by: ["departmentId"], where: { claimStatus: "CLAIMED" }, _count: { _all: true } }),
    prisma.graduate.groupBy({ by: ["departmentId"], where: { claimStatus: "PENDING_REVIEW" }, _count: { _all: true } }),
    prisma.announcement.findMany({
      where: { scope: "UNIVERSITY", archivedAt: null, approvalStatus: "APPROVED", publishedAt: { lte: now } },
      orderBy: { publishedAt: "desc" },
      take: 4,
    }),
  ]);

  const [pendingJobCount, pendingAnnCount] = await Promise.all([
    prisma.jobPosting.count({ where: pendingJobWhere }),
    prisma.announcement.count({ where: pendingAnnWhere }),
  ]);
  const claimed = new Map(claimedByDept.map((g) => [g.departmentId, g._count._all]));
  const pending = new Map(pendingByDept.map((g) => [g.departmentId, g._count._all]));

  const approvals: ApprovalPreview[] = [
    ...pendingJobs.map((j) => ({ id: j.id, kind: "job" as const, title: j.title, departmentName: j.department?.name ?? "—", submittedAt: j.updatedAt.toISOString() })),
    ...pendingAnns.map((a) => ({ id: a.id, kind: "announcement" as const, title: a.title, departmentName: a.department?.name ?? "—", submittedAt: a.updatedAt.toISOString() })),
  ]
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .slice(0, 4);

  const summaries = departments.map((d) => ({
    id: d.id,
    name: d.name,
    graduates: d._count.graduates,
    claimed: claimed.get(d.id) ?? 0,
    pendingClaims: pending.get(d.id) ?? 0,
    coordinators: d._count.coordinators,
  }));

  return {
    stats: {
      totalDepartments,
      activeDepartments,
      totalGraduates,
      activeGraduates,
      pendingClaims,
      upcomingEvents,
      activeJobs,
      pendingApprovals: pendingJobCount + pendingAnnCount,
      departmentsWithoutCoordinator: summaries.filter((d) => d.coordinators === 0).length,
    },
    approvals,
    departments: summaries,
    recentAnnouncements: recentAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      source: "University",
      dateLabel: a.publishedAt ? shortDate(a.publishedAt) : "Draft",
      excerpt: a.body.length > 160 ? `${a.body.slice(0, 157)}…` : a.body,
    })),
  };
}

export async function getUniversityDashboard(): Promise<DashboardResult> {
  await requireUniversityCoordinator();
  try {
    return { ok: true, data: await getDashboardData() };
  } catch (error) {
    console.error("[university] load dashboard failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}
