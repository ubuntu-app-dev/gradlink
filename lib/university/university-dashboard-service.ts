import "server-only";
import { requireUniversityCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { countPendingApprovals } from "./university-approvals-service";

export type UniversityDashboardStats = {
  totalDepartments: number;
  activeDepartments: number;
  totalGraduates: number;
  activeGraduates: number;
  pendingClaims: number;
  totalEvents: number;
  totalJobPostings: number;
  totalAnnouncements: number;
  /** Department jobs and announcements waiting for the university coordinator. */
  pendingApprovals: number;
};

export type UniversityDashboardData = {
  stats: UniversityDashboardStats;
  recentAnnouncements: { id: string; title: string; dateLabel: string; excerpt: string }[];
};

export type DashboardResult =
  | { ok: true; data: UniversityDashboardData }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load this right now. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<UniversityDashboardData>): Promise<DashboardResult> {
  const me = await requireUniversityCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[university] load failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

async function getDashboardData(): Promise<UniversityDashboardData> {
  const [
    totalDepartmentsCount,
    activeDepartmentsCount,
    totalGraduatesCount,
    activeGraduatesCount,
    pendingClaimsCount,
    totalEventsCount,
    totalJobPostingsCount,
    totalAnnouncementsCount,
    recentAnnouncements,
    pendingApprovalsCount,
  ] = await Promise.all([
    // Total departments
    prisma.department.count(),
    // Active departments
    prisma.department.count({ where: { active: true } }),
    // Total graduates
    prisma.graduate.count(),
    // Active graduates (claimed and verified)
    prisma.graduate.count({
      where: {
        claimStatus: "CLAIMED",
        user: { status: "ACTIVE" },
      },
    }),
    // Pending claims
    prisma.claimReview.count({ where: { status: "PENDING" } }),
    // Total events
    prisma.alumniEvent.count(),
    // Total job postings
    prisma.jobPosting.count(),
    // Total announcements
    prisma.announcement.count({ where: { scope: "UNIVERSITY" } }),
    // Recent announcements
    prisma.announcement.findMany({
      where: { scope: "UNIVERSITY", archivedAt: null, publishedAt: { not: null } },
      orderBy: { publishedAt: "desc" },
      take: 5,
    }),
    countPendingApprovals(),
  ]);

  return {
    stats: {
      totalDepartments: totalDepartmentsCount,
      activeDepartments: activeDepartmentsCount,
      totalGraduates: totalGraduatesCount,
      activeGraduates: activeGraduatesCount,
      pendingClaims: pendingClaimsCount,
      totalEvents: totalEventsCount,
      totalJobPostings: totalJobPostingsCount,
      totalAnnouncements: totalAnnouncementsCount,
      pendingApprovals: pendingApprovalsCount,
    },
    recentAnnouncements: recentAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      dateLabel: a.publishedAt ? a.publishedAt.toISOString().split("T")[0] : "Draft",
      excerpt: a.body.length > 160 ? `${a.body.slice(0, 157)}…` : a.body,
    })),
  };
}

export const getUniversityDashboard = () => load(getDashboardData);