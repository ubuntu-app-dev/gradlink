import "server-only";
import type { z } from "zod";
import { requireDepartmentCoordinator } from "@/lib/auth/session";
import type { decideClaimSchema } from "./schemas";
import { prisma } from "@/lib/prisma";
import type { PendingClaim } from "@/types/claims";


import { createViewUrl } from "@/lib/uploads/diploma-storage";

export type DecideResult = { ok: true } | { ok: false; message: string };
export type DiplomaViewResult =
  | { ok: true; url: string | null }
  | { ok: false; message: string };

export type ClaimsResult =
  | { ok: true; data: PendingClaim[] }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the claims. Please try again in a moment.";

async function loadClaims(
  fn: (me: Awaited<ReturnType<typeof requireDepartmentCoordinator>>) => Promise<PendingClaim[]>,
): Promise<ClaimsResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[claims] load failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

interface ReviewWithRelations {
  id: string;
  createdAt: Date;
  evidenceNote: string | null;
  graduate: {
    studentNumber: string;
    firstName: string;
    lastName: string;
    program: { name: string };
    graduationYear: number;
    recordEmail: string | null;
    recordPhone: string | null;
    userId: string | null;
  };
  requester: { email: string };
  documents: { id: string; fileName: string; sizeBytes: number; scanStatus: string }[];
}

/** Get pending claims for the signed-in department coordinator's department. */
export async function getPendingClaims(): Promise<ClaimsResult> {
  return loadClaims(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return [];
    }

    const reviews = await prisma.claimReview.findMany({
      where: {
        graduate: { departmentId },
        status: "PENDING",
      },
      include: {
        graduate: {
          select: {
            studentNumber: true,
            firstName: true,
            lastName: true,
            program: { select: { name: true } },
            graduationYear: true,
            recordEmail: true,
            recordPhone: true,
            userId: true,
          },
        },
        requester: { select: { email: true } },
        documents: {
          where: { deletedAt: null },
          select: { id: true, fileName: true, sizeBytes: true, scanStatus: true },
          take: 1,
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return reviews.map((r: ReviewWithRelations) => ({
      id: r.id,
      submittedAt: r.createdAt.toISOString(),
      student: {
        studentNumber: r.graduate.studentNumber,
        fullName: `${r.graduate.firstName} ${r.graduate.lastName}`,
        program: r.graduate.program.name,
        graduationYear: r.graduate.graduationYear,
      },
      recordContact: r.graduate.recordEmail
        ? maskContact(r.graduate.recordEmail)
        : r.graduate.recordPhone
          ? maskContact(r.graduate.recordPhone)
          : null,
      requestedEmail: r.requester.email, // the email the graduate registered with
      diploma: r.documents[0]
        ? {
            fileName: r.documents[0].fileName,
            sizeLabel: formatSize(r.documents[0].sizeBytes),
          }
        : null,
      evidenceNote: r.evidenceNote ?? "",
    }));
  });
}

/** Opens one diploma for the coordinator. Demo: no file exists, so the url is null and the screen explains that. */
export async function getDiplomaView(
  claimId: string,
): Promise<DiplomaViewResult> {
  const me = await requireDepartmentCoordinator();

  const review = await prisma.claimReview.findUnique({
    where: { id: claimId },
    include: {
      graduate: { select: { departmentId: true } },
      documents: {
        where: { deletedAt: null, scanStatus: "CLEAN" },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!review || review.graduate.departmentId !== me.departmentId) {
    return { ok: false, message: "Not found" };
  }

  const document = review.documents[0];
  if (!document) {
    return { ok: false, message: "No clean diploma available" };
  }

  // Log the view
  await prisma.auditLog.create({
    data: {
      actorId: me.userId,
      action: "claim.document.viewed",
      entity: "ClaimReview",
      entityId: claimId,
    },
  });

  return { ok: true, url: await createViewUrl(document.id) };
}

export async function decideClaim(
  input: z.infer<typeof decideClaimSchema>,
): Promise<DecideResult> {
  const me = await requireDepartmentCoordinator();

  const review = await prisma.claimReview.findUnique({
    where: { id: input.claimId },
    include: {
      graduate: {
        select: {
          departmentId: true,
          userId: true,
          claimStatus: true,
        },
      },
    },
  });

  if (!review || review.graduate.departmentId !== me.departmentId) {
    return { ok: false, message: "Not found" };
  }

  if (review.status !== "PENDING" || review.graduate.claimStatus !== "PENDING_REVIEW") {
    return { ok: false, message: "This claim has already been decided" };
  }

  const now = new Date();
  const DIPLOMA_RETENTION_DAYS = 7;
  const deleteAfter = new Date(now.getTime() + DIPLOMA_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  try {
    await prisma.$transaction(async (tx) => {
      if (input.decision === "approve") {
        // Update graduate record
        await tx.graduate.update({
          where: { id: review.graduateId },
          data: {
            claimStatus: "CLAIMED",
            claimMethod: "COORDINATOR_REVIEW",
            claimedAt: now,
            claimVerifiedById: me.userId,
          },
        });

        // The coordinator confirmed who they are, so the account can be used straight away.
        // (There is no email-verification step yet; add one here if email sending is set up.)
        await tx.user.update({
          where: { id: review.requesterId },
          data: { status: "ACTIVE" },
        });
        await tx.notification.create({
          data: {
            userId: review.requesterId,
            message: "Your department coordinator confirmed your registration. Welcome to GradLink!",
          },
        });

        // Update claim review
        await tx.claimReview.update({
          where: { id: input.claimId },
          data: {
            status: "APPROVED",
            decidedById: me.userId,
            decidedAt: now,
            decisionNote: input.note ?? null,
          },
        });

        // Set deleteAfter on documents
        await tx.claimDocument.updateMany({
          where: { reviewId: input.claimId, deletedAt: null },
          data: { deleteAfter },
        });

        // Audit log
        await tx.auditLog.create({
          data: {
            actorId: me.userId,
            action: "claim.approved",
            entity: "ClaimReview",
            entityId: input.claimId,
            meta: { graduateId: review.graduateId },
          },
        });
      } else {
        // Reject
        // Release the record so the real graduate can still claim it, and disable the rejected account.
        await tx.graduate.update({
          where: { id: review.graduateId },
          data: {
            claimStatus: "UNCLAIMED",
            claimMethod: null,
            userId: null,
          },
        });
        await tx.user.update({
          where: { id: review.requesterId },
          data: { status: "DISABLED", sessionVersion: { increment: 1 } },
        });

        // Update claim review
        await tx.claimReview.update({
          where: { id: input.claimId },
          data: {
            status: "REJECTED",
            decidedById: me.userId,
            decidedAt: now,
            decisionNote: input.note,
          },
        });

        // Set deleteAfter on documents
        await tx.claimDocument.updateMany({
          where: { reviewId: input.claimId, deletedAt: null },
          data: { deleteAfter },
        });

        // Audit log
        await tx.auditLog.create({
          data: {
            actorId: me.userId,
            action: "claim.rejected",
            entity: "ClaimReview",
            entityId: input.claimId,
            meta: { graduateId: review.graduateId, reason: input.note },
          },
        });
      }
    });

    return { ok: true };
  } catch (error) {
    console.error("[claims] decide failed", error);
    return { ok: false, message: "Failed to process decision. Please try again." };
  }
}

function maskContact(contact: string): string {
  if (contact.includes("@")) {
    const [local, domain] = contact.split("@");
    return `${local[0]}*****@${domain}`;
  }
  if (contact.length > 4) {
    return `${contact.slice(0, 2)}***${contact.slice(-2)}`;
  }
  return "***";
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
