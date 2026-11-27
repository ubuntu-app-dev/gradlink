import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ApprovalStatus } from "@/generated/prisma/enums";

export type ApprovalItem = {
  id: string;
  kind: "job" | "announcement";
  title: string;
  /** Announcement body, or the job's company · location · industry. */
  summary: string;
  applyUrl: string | null;
  publishedAt: string | null;
  departmentName: string;
  submittedBy: string;
  submittedAt: string;
  approvalStatus: ApprovalStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
};

export type ApprovalsResult =
  | { ok: true; pending: ApprovalItem[]; recent: ApprovalItem[] }
  | { ok: false; message: string };

export type DecideResult = { ok: true } | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the approval queue. Please try again in a moment.";
const RECENT = 20;

const jobSelect = {
  id: true, title: true, company: true, location: true, industry: true, applyUrl: true,
  createdAt: true, updatedAt: true, approvalStatus: true, reviewNote: true, reviewedAt: true,
  department: { select: { name: true } },
  createdBy: { select: { email: true } },
} as const;

const announcementSelect = {
  id: true, title: true, body: true, publishedAt: true,
  createdAt: true, updatedAt: true, approvalStatus: true, reviewNote: true, reviewedAt: true,
  department: { select: { name: true } },
  createdBy: { select: { email: true } },
} as const;

type JobRow = { id: string; title: string; company: string; location: string; industry: string; applyUrl: string; updatedAt: Date; approvalStatus: ApprovalStatus; reviewNote: string | null; reviewedAt: Date | null; department: { name: string } | null; createdBy: { email: string } | null };
type AnnouncementRow = { id: string; title: string; body: string; publishedAt: Date | null; updatedAt: Date; approvalStatus: ApprovalStatus; reviewNote: string | null; reviewedAt: Date | null; department: { name: string } | null; createdBy: { email: string } | null };

const fromJob = (j: JobRow): ApprovalItem => ({
  id: j.id,
  kind: "job",
  title: j.title,
  summary: `${j.company} · ${j.location} · ${j.industry}`,
  applyUrl: j.applyUrl,
  publishedAt: null,
  departmentName: j.department?.name ?? "—",
  submittedBy: j.createdBy?.email ?? "—",
  // updatedAt: an edited post is re-submitted, so the latest change is what's waiting.
  submittedAt: j.updatedAt.toISOString(),
  approvalStatus: j.approvalStatus,
  reviewNote: j.reviewNote,
  reviewedAt: j.reviewedAt?.toISOString() ?? null,
});

const fromAnnouncement = (a: AnnouncementRow): ApprovalItem => ({
  id: a.id,
  kind: "announcement",
  title: a.title,
  summary: a.body,
  applyUrl: null,
  publishedAt: a.publishedAt?.toISOString() ?? null,
  departmentName: a.department?.name ?? "—",
  submittedBy: a.createdBy?.email ?? "—",
  submittedAt: a.updatedAt.toISOString(),
  approvalStatus: a.approvalStatus,
  reviewNote: a.reviewNote,
  reviewedAt: a.reviewedAt?.toISOString() ?? null,
});

/** Department jobs and announcements waiting for a decision (oldest first), plus the latest decisions. */
export async function getApprovals(): Promise<ApprovalsResult> {
  await requireUniversityCoordinator();
  try {
    const fromDepartments = { departmentId: { not: null } };
    const announcementsFromDepartments = { scope: "DEPARTMENT" as const };
    const [pendingJobs, pendingAnnouncements, recentJobs, recentAnnouncements] = await Promise.all([
      prisma.jobPosting.findMany({
        where: { ...fromDepartments, approvalStatus: "PENDING" },
        select: jobSelect,
        orderBy: { updatedAt: "asc" },
      }),
      prisma.announcement.findMany({
        where: { ...announcementsFromDepartments, approvalStatus: "PENDING", archivedAt: null },
        select: announcementSelect,
        orderBy: { updatedAt: "asc" },
      }),
      prisma.jobPosting.findMany({
        where: { ...fromDepartments, approvalStatus: { not: "PENDING" }, reviewedAt: { not: null } },
        select: jobSelect,
        orderBy: { reviewedAt: "desc" },
        take: RECENT,
      }),
      prisma.announcement.findMany({
        where: { ...announcementsFromDepartments, approvalStatus: { not: "PENDING" }, reviewedAt: { not: null } },
        select: announcementSelect,
        orderBy: { reviewedAt: "desc" },
        take: RECENT,
      }),
    ]);

    const pending = [...pendingJobs.map(fromJob), ...pendingAnnouncements.map(fromAnnouncement)].sort((a, b) =>
      a.submittedAt.localeCompare(b.submittedAt),
    );
    const recent = [...recentJobs.map(fromJob), ...recentAnnouncements.map(fromAnnouncement)]
      .sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""))
      .slice(0, RECENT);
    return { ok: true, pending, recent };
  } catch (error) {
    console.error("[university] load approvals failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** How many items are waiting, for the dashboard and the sidebar. */
export async function countPendingApprovals(): Promise<number> {
  await requireUniversityCoordinator();
  const [jobs, announcements] = await Promise.all([
    prisma.jobPosting.count({ where: { departmentId: { not: null }, approvalStatus: "PENDING" } }),
    prisma.announcement.count({ where: { scope: "DEPARTMENT", approvalStatus: "PENDING", archivedAt: null } }),
  ]);
  return jobs + announcements;
}

/**
 * Approve or reject one department post. Only a PENDING post can be decided, so two coordinators clicking at once,
 * or a department editing it in between, can't produce a stale decision. The department coordinator is notified.
 */
export async function decideApproval(input: {
  id: string;
  kind: "job" | "announcement";
  decision: "approve" | "reject";
  note?: string;
}): Promise<DecideResult> {
  const me = await requireUniversityCoordinator();
  const status: ApprovalStatus = input.decision === "approve" ? "APPROVED" : "REJECTED";
  const data = {
    approvalStatus: status,
    reviewedById: me.userId,
    reviewedAt: new Date(),
    reviewNote: input.note?.trim() || null,
  };

  try {
    return await prisma.$transaction(async (tx) => {
      let title: string;
      let creatorId: string | null;
      if (input.kind === "job") {
        const post = await tx.jobPosting.findFirst({
          where: { id: input.id, departmentId: { not: null }, approvalStatus: "PENDING" },
          select: { title: true, createdById: true },
        });
        if (!post) return { ok: false, message: "This post was already decided or changed. Refresh the page." };
        await tx.jobPosting.update({ where: { id: input.id }, data });
        ({ title, createdById: creatorId } = post);
      } else {
        const post = await tx.announcement.findFirst({
          where: { id: input.id, scope: "DEPARTMENT", approvalStatus: "PENDING" },
          select: { title: true, createdById: true },
        });
        if (!post) return { ok: false, message: "This post was already decided or changed. Refresh the page." };
        await tx.announcement.update({ where: { id: input.id }, data });
        ({ title, createdById: creatorId } = post);
      }

      const label = input.kind === "job" ? "job posting" : "announcement";
      if (creatorId)
        await tx.notification.create({
          data: {
            userId: creatorId,
            message:
              status === "APPROVED"
                ? `Your ${label} "${title}" was approved and is now visible to graduates.`
                : `Your ${label} "${title}" was not approved: ${data.reviewNote}`,
          },
        });
      await tx.auditLog.create({
        data: {
          actorId: me.userId,
          action: `${input.kind}.${status === "APPROVED" ? "approved" : "rejected"}`,
          entity: input.kind === "job" ? "JobPosting" : "Announcement",
          entityId: input.id,
          meta: data.reviewNote ? { note: data.reviewNote } : undefined,
        },
      });
      return { ok: true as const };
    });
  } catch (error) {
    console.error("[university] decide approval failed", error);
    return { ok: false, message: "We couldn't save that decision. Please try again." };
  }
}
