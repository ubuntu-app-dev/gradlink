export type AnnouncementStatus = "draft" | "scheduled" | "published" | "archived";

/** Where an announcement is in its life, from its dates. Approval is tracked separately (approvalStatus). */
export function announcementStatus(publishedAt: Date | null, archivedAt: Date | null): AnnouncementStatus {
  if (archivedAt) return "archived";
  if (!publishedAt) return "draft";
  return publishedAt > new Date() ? "scheduled" : "published";
}
