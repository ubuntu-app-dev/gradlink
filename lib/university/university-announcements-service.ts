import "server-only";
import { requireUniversityCoordinator, type UniversityCoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { announcementStatus, type AnnouncementStatus } from "@/lib/posts/announcement-status";

export type { AnnouncementStatus };

export type UniversityAnnouncement = {
  id: string;
  title: string;
  body: string;
  scope: "UNIVERSITY" | "DEPARTMENT";
  departmentId: string | null;
  universityId: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  status: AnnouncementStatus;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementsManagementResult =
  | { ok: true; data: UniversityAnnouncement[] }
  | { ok: false; message: string };

export type CreateAnnouncementResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateAnnouncementResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the announcements. Please try again in a moment.";
const NOT_FOUND = "Announcement not found.";
const universityOnly = (id: string) => ({ id, scope: "UNIVERSITY" as const });

async function change(
  label: string,
  fn: (me: UniversityCoordinatorSession) => Promise<UpdateAnnouncementResult>,
): Promise<UpdateAnnouncementResult> {
  const me = await requireUniversityCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error(`[university] ${label} announcement failed`, error);
    return { ok: false, message: `Failed to ${label} announcement. Please try again.` };
  }
}

/** University-wide announcements. Department announcements are reviewed on the Approvals page. */
export async function getUniversityAnnouncements(): Promise<AnnouncementsManagementResult> {
  await requireUniversityCoordinator();
  try {
    const rows = await prisma.announcement.findMany({
      where: { scope: "UNIVERSITY" },
      orderBy: { createdAt: "desc" },
    });
    return {
      ok: true,
      data: rows.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        scope: a.scope,
        departmentId: a.departmentId,
        universityId: a.universityId,
        publishedAt: a.publishedAt?.toISOString() ?? null,
        archivedAt: a.archivedAt?.toISOString() ?? null,
        status: announcementStatus(a.publishedAt, a.archivedAt),
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error("[university] load announcements failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** A university-wide announcement; approved straight away. publishedAt null = draft. */
export async function createUniversityAnnouncement(input: {
  title: string;
  body: string;
  publishedAt: Date | null;
}): Promise<CreateAnnouncementResult> {
  const me = await requireUniversityCoordinator();
  try {
    const university = await prisma.university.findFirst({ where: { active: true }, select: { id: true } });
    const announcement = await prisma.announcement.create({
      data: {
        ...input,
        scope: "UNIVERSITY",
        universityId: university?.id ?? null,
        createdById: me.userId,
        approvalStatus: "APPROVED",
        reviewedById: me.userId,
        reviewedAt: new Date(),
      },
    });
    return { ok: true, id: announcement.id };
  } catch (error) {
    console.error("[university] create announcement failed", error);
    return { ok: false, message: "Failed to create announcement. Please try again." };
  }
}

export async function updateUniversityAnnouncement(
  id: string,
  data: { title?: string; body?: string; publishedAt?: Date | null },
): Promise<UpdateAnnouncementResult> {
  return change("update", async () => {
    const { count } = await prisma.announcement.updateMany({ where: universityOnly(id), data });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

/** Soft delete: graduates stop seeing it; it can be restored. */
export async function archiveUniversityAnnouncement(id: string): Promise<UpdateAnnouncementResult> {
  return change("archive", async () => {
    const { count } = await prisma.announcement.updateMany({
      where: universityOnly(id),
      data: { archivedAt: new Date() },
    });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function restoreUniversityAnnouncement(id: string): Promise<UpdateAnnouncementResult> {
  return change("restore", async () => {
    const { count } = await prisma.announcement.updateMany({
      where: { ...universityOnly(id), archivedAt: { not: null } },
      data: { archivedAt: null },
    });
    return count ? { ok: true } : { ok: false, message: "That announcement isn't archived." };
  });
}
