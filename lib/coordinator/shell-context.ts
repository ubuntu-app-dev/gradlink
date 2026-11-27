import "server-only";
import { cache } from "react";
import { requireCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type ShellContext = {
  email: string;
  roleLabel: string;
  departmentName: string | null;
  /** href → number waiting there (shown as a badge in the navigation). */
  badges: Record<string, number>;
};

/** Who is signed in and what's waiting for them. Cached per request: the sidebar and the phone menu share it. */
export const getShellContext = cache(async (): Promise<ShellContext> => {
  const me = await requireCoordinator();

  if (me.role === "UNIVERSITY_COORDINATOR") {
    const [jobs, announcements] = await Promise.all([
      prisma.jobPosting.count({ where: { departmentId: { not: null }, approvalStatus: "PENDING" } }),
      prisma.announcement.count({ where: { scope: "DEPARTMENT", approvalStatus: "PENDING", archivedAt: null } }),
    ]);
    return {
      email: me.email,
      roleLabel: "University Coordinator",
      departmentName: null,
      badges: { "/university/approvals": jobs + announcements },
    };
  }

  const [department, claims] = await Promise.all([
    me.departmentId
      ? prisma.department.findUnique({ where: { id: me.departmentId }, select: { name: true } })
      : null,
    me.departmentId
      ? prisma.claimReview.count({ where: { status: "PENDING", graduate: { departmentId: me.departmentId } } })
      : 0,
  ]);
  return {
    email: me.email,
    roleLabel: "Department Coordinator",
    departmentName: department?.name ?? null,
    badges: { "/department/claims": claims },
  };
});
