import "server-only";
import type {
  AuthResult,
  ClaimCodeResult,
  ClaimStartResult,
  DiplomaUploadResult,
  RegisterResult,
  ResendResult,
} from "@/types/auth";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { readClaimToken, signClaimToken } from "@/lib/auth/claim-token";
import { DIPLOMA_UPLOADS_ENABLED } from "@/lib/uploads/diploma-rules";
import { createUploadTarget } from "@/lib/uploads/diploma-storage";
import type {
  CoordinatorLoginValues,
  GraduateLoginValues,
  RecordLookupValues,
  RegisterSubmitValues,
} from "./schemas";

let dummyHash: string | undefined;

const NO_MATCH =
  "We couldn't match these details to a graduate record. Check them and try again, or contact your department coordinator.";
const expired = () => ({
  ok: false as const,
  field: "claimToken",
  message: "Your session expired. Please start again.",
});
const LOOKUP_LIMIT = 5; // failed lookups per student number, and 20 per IP address, every 15 minutes
const WINDOW_MS = 15 * 60 * 1000;

async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/* ───────────── Sign-in ───────────── */

export async function signInGraduate(
  values: GraduateLoginValues,
): Promise<AuthResult> {
  // Real: graduates sign in against the database. (Registration and coordinator sign-in below are still the demo.)
  const email = values.email.trim().toLowerCase();
  const since = new Date(Date.now() - 15 * 60 * 1000);

  // Throttle: five failed attempts for this email in 15 minutes pauses sign-in for that email.
  const failures = await prisma.auditLog.count({
    where: {
      action: "login.failed",
      entity: "User",
      entityId: email,
      createdAt: { gt: since },
    },
  });
  if (failures >= 5)
    return {
      ok: false,
      message: "Too many attempts. Please wait 15 minutes and try again.",
    };

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      role: true,
      status: true,
      sessionVersion: true,
    },
  });
  // Always compare against a hash, even for an unknown email, so the response time doesn't reveal which emails exist.
  dummyHash ??= await bcrypt.hash("not-a-real-password", 12);
  const matches = await bcrypt.compare(
    values.password,
    user?.passwordHash ?? dummyHash,
  );

  if (!user || !matches || user.role !== "GRADUATE") {
    await prisma.auditLog.create({
      data: { action: "login.failed", entity: "User", entityId: email },
    });
    return { ok: false, message: "Email or password is incorrect." };
  }
  // The password was right, so it is safe to explain why the account can't be used yet.
  if (user.status === "PENDING_REVIEW")
    return {
      ok: false,
      message:
        "Your registration is waiting for your department coordinator to confirm it's you.",
    };
  if (user.status === "PENDING_EMAIL_VERIFICATION")
    return {
      ok: false,
      message:
        "Please open the verification link we emailed you, then sign in.",
    };
  if (user.status === "DISABLED") {
    // The password was right: if their registration was rejected, tell them why and what to do.
    const rejected = await prisma.claimReview.findFirst({
      where: { requesterId: user.id, status: "REJECTED" },
      orderBy: { decidedAt: "desc" },
      select: { decisionNote: true },
    });
    if (rejected)
      return {
        ok: false,
        message: `Your registration wasn't approved${rejected.decisionNote ? `: ${rejected.decisionNote}` : "."} You can register again, or contact your department coordinator.`,
      };
  }
  if (user.status !== "ACTIVE")
    return { ok: false, message: "Email or password is incorrect." };

  await createSession(user);
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "login.succeeded",
      entity: "User",
      entityId: user.id,
    },
  });
  return { ok: true, redirectTo: "/graduate" };
}

export async function signInCoordinator(
  values: CoordinatorLoginValues,
): Promise<AuthResult> {
  const email = values.email.trim().toLowerCase();
  const since = new Date(Date.now() - 15 * 60 * 1000);

  // Throttle: five failed attempts for this email in 15 minutes pauses sign-in for that email.
  const failures = await prisma.auditLog.count({
    where: {
      action: "login.failed",
      entity: "User",
      entityId: email,
      createdAt: { gt: since },
    },
  });
  if (failures >= 5)
    return {
      ok: false,
      message: "Too many attempts. Please wait 15 minutes and try again.",
    };

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      role: true,
      status: true,
      sessionVersion: true,
      mustChangePassword: true,
    },
  });

  // Always compare against a hash, even for an unknown email, so the response time doesn't reveal which emails exist.
  dummyHash ??= await bcrypt.hash("not-a-real-password", 12);
  const matches = await bcrypt.compare(
    values.password,
    user?.passwordHash ?? dummyHash,
  );

  if (
    !user ||
    !matches ||
    (user.role !== "DEPARTMENT_COORDINATOR" &&
      user.role !== "UNIVERSITY_COORDINATOR")
  ) {
    await prisma.auditLog.create({
      data: { action: "login.failed", entity: "User", entityId: email },
    });
    return { ok: false, message: "Email or password is incorrect." };
  }

  if (user.status !== "ACTIVE")
    return { ok: false, message: "Email or password is incorrect." };

  await createSession(user);
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "login.succeeded",
      entity: "User",
      entityId: user.id,
    },
  });

  const home = user.role === "UNIVERSITY_COORDINATOR" ? "/university" : "/department";
  // A temporary password from the university coordinator must be replaced first.
  const redirectTo = user.mustChangePassword ? `${home}/settings` : home;
  return { ok: true, redirectTo };
}

/* ───────────── Registration: claiming a graduate record ───────────── */

/*
 * How a graduate gets an account:
 *  1. The university coordinator imports the registrar's records (Graduate rows, UNCLAIMED).
 *  2. The graduate finds their record here (student number + last name + graduation year).
 *  3. They create their sign-in; the account is PENDING_REVIEW and a ClaimReview goes to their department coordinator.
 *  4. The department coordinator approves (account becomes ACTIVE) or rejects (the record is released again).
 * Nobody can sign in as a graduate without step 4.
 */

/** Step 1. Match the record. Same answer for "no such record" and "already claimed", so nobody can probe student numbers. */
export async function startClaim(values: RecordLookupValues): Promise<ClaimStartResult> {
  const studentNumber = values.studentNumber.trim().toUpperCase();
  const ip = await clientIp();
  const since = new Date(Date.now() - WINDOW_MS);

  const [bySn, byIp] = await Promise.all([
    prisma.claimAttempt.count({
      where: { studentNumberTried: studentNumber, createdAt: { gt: since }, outcome: { in: ["NO_MATCH", "ALREADY_CLAIMED"] } },
    }),
    ip ? prisma.claimAttempt.count({ where: { ip, createdAt: { gt: since } } }) : 0,
  ]);
  if (bySn >= LOOKUP_LIMIT || byIp >= LOOKUP_LIMIT * 4)
    return { ok: false, message: "Too many attempts. Please wait 15 minutes and try again." };

  const graduate = await prisma.graduate.findFirst({
    where: {
      studentNumber: { equals: studentNumber, mode: "insensitive" },
      lastName: { equals: values.lastName.trim(), mode: "insensitive" },
      graduationYear: Number(values.graduationYear),
    },
    select: { id: true, claimStatus: true, userId: true },
  });

  const claimable = graduate && !graduate.userId && (graduate.claimStatus === "UNCLAIMED" || graduate.claimStatus === "REVOKED");
  await prisma.claimAttempt.create({
    data: {
      graduateId: graduate?.id ?? null,
      studentNumberTried: studentNumber,
      ip,
      outcome: !graduate ? "NO_MATCH" : claimable ? "REVIEW_REQUESTED" : "ALREADY_CLAIMED",
    },
  });
  if (!graduate || !claimable) return { ok: false, message: NO_MATCH };

  return { ok: true, claimToken: await signClaimToken(graduate.id), route: "review" };
}

/** Codes by email/SMS aren't used: every claim is confirmed by the department coordinator. */
export async function verifyClaimCode(): Promise<ClaimCodeResult> {
  return { ok: false, message: "Verification codes aren't used. Your department coordinator confirms your registration." };
}

export async function resendClaimCode(): Promise<ResendResult> {
  return { ok: false, message: "Verification codes aren't used. Your department coordinator confirms your registration." };
}

/** Kept for the form's "I can't access that contact" link: every claim already goes to review, so just renew the token. */
export async function switchToManualReview(token: string): Promise<ClaimCodeResult> {
  const graduateId = await readClaimToken(token);
  if (!graduateId) return expired();
  return { ok: true, claimToken: await signClaimToken(graduateId) };
}

/** Review route: ask for permission to upload the diploma. Only when private storage is connected. */
export async function createDiplomaUpload(token: string): Promise<DiplomaUploadResult> {
  if (!(await readClaimToken(token))) return expired();
  if (!DIPLOMA_UPLOADS_ENABLED)
    return { ok: false, message: "Document uploads aren't available yet. Continue without one." };
  const target = await createUploadTarget();
  return { ok: true, uploadId: target.uploadId, uploadUrl: target.uploadUrl };
}

/** Final step: create the account, waiting for the department coordinator's approval. */
export async function registerGraduate(values: RegisterSubmitValues): Promise<RegisterResult> {
  const graduateId = await readClaimToken(values.claimToken);
  if (!graduateId) return expired();

  const email = values.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(values.password, 12);
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction: if someone else claimed it since step 1, this claim must lose.
      const graduate = await tx.graduate.findUnique({
        where: { id: graduateId },
        select: { claimStatus: true, userId: true },
      });
      if (!graduate || graduate.userId || (graduate.claimStatus !== "UNCLAIMED" && graduate.claimStatus !== "REVOKED"))
        return { ok: false as const, message: NO_MATCH };

      // An email can be reused only by a graduate account that was rejected earlier and is linked to nothing.
      const existing = await tx.user.findUnique({
        where: { email },
        select: { id: true, role: true, status: true, graduate: { select: { id: true } } },
      });
      const reusable = existing && existing.role === "GRADUATE" && existing.status === "DISABLED" && !existing.graduate;
      if (existing && !reusable)
        return { ok: false as const, field: "email", message: "An account with this email already exists. Sign in instead." };

      const account = {
        passwordHash,
        status: "PENDING_REVIEW" as const,
        consentedAt: now,
        consentVersion: "2026-01",
      };
      const user = reusable
        ? await tx.user.update({
            where: { id: existing.id },
            data: { ...account, sessionVersion: { increment: 1 } },
            select: { id: true },
          })
        : await tx.user.create({ data: { ...account, email, role: "GRADUATE" }, select: { id: true } });

      // updateMany with the status in the filter: a concurrent claim that got here first makes this a no-op.
      const linked = await tx.graduate.updateMany({
        where: { id: graduateId, userId: null, claimStatus: { in: ["UNCLAIMED", "REVOKED"] } },
        data: { userId: user.id, claimStatus: "PENDING_REVIEW", claimMethod: "COORDINATOR_REVIEW" },
      });
      if (!linked.count) throw new Error("claim race lost");

      const review = await tx.claimReview.create({
        data: { graduateId, requesterId: user.id, evidenceNote: values.evidenceNote?.trim() || null },
        select: { id: true },
      });
      if (DIPLOMA_UPLOADS_ENABLED && values.diplomaUploadId)
        await tx.claimDocument.updateMany({
          where: { id: values.diplomaUploadId, reviewId: null },
          data: { reviewId: review.id },
        });

      await tx.auditLog.create({
        data: { actorId: user.id, action: "claim.requested", entity: "Graduate", entityId: graduateId, ip: await clientIp() },
      });
      return { ok: true as const, outcome: "pending_review" as const };
    });
  } catch (error) {
    console.error("[auth] register failed", error);
    return { ok: false, message: NO_MATCH };
  }
}
