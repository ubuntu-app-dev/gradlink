import "server-only";
import { requireDepartmentCoordinator, type DepartmentCoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ApprovalStatus } from "@/generated/prisma/client";
import { announcementStatus, type AnnouncementStatus } from "@/lib/posts/announcement-status";

export type { AnnouncementStatus };

export type DepartmentAnnouncement = {
  id: string;
  title: string;
  body: string;
  scope: "DEPARTMENT" | "UNIVERSITY";
  departmentId: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  status: AnnouncementStatus;
  approvalStatus: ApprovalStatus;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementsManagementResult =
  | { ok: true; data: DepartmentAnnouncement[] }
  | { ok: false; message: string };

export type CreateAnnouncementResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateAnnouncementResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the announcements. Please try again in a moment.";
const NOT_FOUND = "That announcement wasn't found in your department.";

const own = (me: DepartmentCoordinatorSession, id: string) => ({
  id,
  scope: "DEPARTMENT" as const,
  departmentId: me.departmentId,
});

async function change(
  label: string,
  fn: (me: DepartmentCoordinatorSession) => Promise<UpdateAnnouncementResult>,
): Promise<UpdateAnnouncementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error(`[department] ${label} announcement failed`, error);
    return { ok: false, message: `Failed to ${label} announcement. Please try again.` };
  }
}

/** This department's announcements (every state), plus the university's approved ones for reference. */
export async function getDepartmentAnnouncements(): Promise<AnnouncementsManagementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const rows = await prisma.announcement.findMany({
      where: {
        OR: [
          { scope: "UNIVERSITY", approvalStatus: "APPROVED", publishedAt: { not: null } },
          { scope: "DEPARTMENT", departmentId: me.departmentId },
        ],
      },
      orderBy: [{ createdAt: "desc" }],
    });
    return {
      ok: true,
      data: rows.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        scope: a.scope,
        departmentId: a.departmentId,
        publishedAt: a.publishedAt?.toISOString() ?? null,
        archivedAt: a.archivedAt?.toISOString() ?? null,
        status: announcementStatus(a.publishedAt, a.archivedAt),
        approvalStatus: a.approvalStatus,
        reviewNote: a.reviewNote,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error("[department] load announcements failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** New department announcements wait for the university coordinator's approval. publishedAt null = draft. */
export async function createDepartmentAnnouncement(input: {
  title: string;
  body: string;
  publishedAt: Date | null;
}): Promise<CreateAnnouncementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const announcement = await prisma.announcement.create({
      data: {
        title: input.title,
        body: input.body,
        scope: "DEPARTMENT",
        departmentId: me.departmentId,
        publishedAt: input.publishedAt,
        createdById: me.userId,
        approvalStatus: "PENDING",
      },
    });
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "announcement.submitted", entity: "Announcement", entityId: announcement.id },
    });
    return { ok: true, id: announcement.id };
  } catch (error) {
    console.error("[department] create announcement failed", error);
    return { ok: false, message: "Failed to create announcement. Please try again." };
  }
}

/**
 * Edit title, body or publish time. Changing the title or body sends it back for approval. Changing only the
 * schedule (e.g. "publish now") keeps the approval, because the approved content stays the same.
 */
export async function updateDepartmentAnnouncement(
  id: string,
  data: { title?: string; body?: string; publishedAt?: Date | null },
): Promise<UpdateAnnouncementResult> {
  return change("update", async (me) => {
    const current = await prisma.announcement.findFirst({
      where: own(me, id),
      select: { title: true, body: true },
    });
    if (!current) return { ok: false, message: NOT_FOUND };

    const contentChanged =
      (data.title !== undefined && data.title !== current.title) ||
      (data.body !== undefined && data.body !== current.body);

    await prisma.announcement.update({
      where: { id },
      data: {
        ...data,
        ...(contentChanged && { approvalStatus: "PENDING", reviewedById: null, reviewedAt: null, reviewNote: null }),
      },
    });
    return { ok: true };
  });
}

/** Soft delete: graduates stop seeing it; it can be restored. */
export async function archiveDepartmentAnnouncement(id: string): Promise<UpdateAnnouncementResult> {
  return change("archive", async (me) => {
    const { count } = await prisma.announcement.updateMany({
      where: own(me, id),
      data: { archivedAt: new Date() },
    });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function restoreDepartmentAnnouncement(id: string): Promise<UpdateAnnouncementResult> {
  return change("restore", async (me) => {
    const { count } = await prisma.announcement.updateMany({
      where: { ...own(me, id), archivedAt: { not: null } },
      data: { archivedAt: null },
    });
    return count ? { ok: true } : { ok: false, message: "That announcement isn't archived." };
  });
}
