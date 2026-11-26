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
import { createUploadTarget } from "@/lib/uploads/diploma-storage";
import type {
  CoordinatorLoginValues,
  GraduateLoginValues,
  RecordLookupValues,
  RegisterSubmitValues,
} from "./schemas";

/**
 * The seam between the forms and your backend. Graduate SIGN-IN is real (database + session). Registration and coordinator
 * sign-in below are still demo stubs.
 *
 *  - AUTH_DEMO=true  → pretend to succeed, so the screens and flows can be previewed.
 *  - otherwise       → return "not connected", so a demo can never be mistaken for real security.
 *
 * Demo rules for registration (student number):
 *   0000…  → no match            C…  → already claimed (same message as no match, on purpose)
 *   R…     → no contact on file, so coordinator review          anything else → code to the contact on file (code is 123456)
 *
 * The claim token below is an UNSIGNED demo token. In production it must be a server-side record (see prisma/schema.prisma,
 * ClaimAttempt) or a signed, expiring token, so the browser can never choose which record it is claiming.
 */

let dummyHash: string | undefined;
const demo = () => process.env.AUTH_DEMO === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const notConnected = () => ({
  ok: false as const,
  message:
    "Not connected to the database yet. Set AUTH_DEMO=true in .env.local to preview the flow.",
});
const DEMO_CODE = "123456";

type ClaimState = { route: "code" | "review"; verified: boolean };
const encode = (s: ClaimState) =>
  Buffer.from(JSON.stringify(s)).toString("base64url");
const decode = (token: string): ClaimState | null => {
  try {
    const s = JSON.parse(Buffer.from(token, "base64url").toString());
    return s?.route === "code" || s?.route === "review"
      ? { route: s.route, verified: s.verified === true }
      : null;
  } catch {
    return null;
  }
};
const expired = () => ({
  ok: false as const,
  field: "claimToken",
  message: "Your session expired. Please start again.",
});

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
  _values: CoordinatorLoginValues,
): Promise<AuthResult> {
  if (!demo()) return notConnected();
  await wait(800);
  // Real version: require role DEPARTMENT_COORDINATOR or UNIVERSITY_COORDINATOR and an ACTIVE account,
  // then redirect by role ("/department" or "/university"). Log failed attempts (audit log).
  return { ok: true, redirectTo: "/department" };
}

/* ───────────── Registration: claiming a graduate record ───────────── */

/** Step 1. Match the record, then either send a code to the contact the registrar has on file or fall back to review. */
export async function startClaim(
  values: RecordLookupValues,
): Promise<ClaimStartResult> {
  if (!demo()) return notConnected();
  await wait(700);
  const sn = values.studentNumber.toUpperCase();
  // Same answer for "no such record" and "already claimed", so nobody can probe which student numbers exist.
  if (sn.startsWith("0000") || sn.startsWith("C")) {
    return {
      ok: false,
      message:
        "We couldn't match these details to a graduate record. Check them and try again, or contact your department coordinator.",
    };
  }
  if (sn.startsWith("R"))
    return {
      ok: true,
      claimToken: encode({ route: "review", verified: false }),
      route: "review",
    };
  // Real version: find the Graduate by studentNumber + lastName + graduationYear (case-insensitive). If it is missing or
  // already CLAIMED, return the generic message above (and notify the contact on file when it was already claimed).
  // Rate-limit by IP and by student number. If recordEmail or recordPhone exists, create a ClaimAttempt with a hashed
  // 6-digit code that expires in 10 minutes, send it to that contact, and return the MASKED contact only.
  return {
    ok: true,
    claimToken: encode({ route: "code", verified: false }),
    route: "code",
    channel: "email",
    maskedContact: "m*****@gmail.com",
    demoHint: `Demo mode: the code is ${DEMO_CODE}.`,
  };
}

/** Step 2a. Check the code. */
export async function verifyClaimCode(
  token: string,
  code: string,
): Promise<ClaimCodeResult> {
  if (!demo()) return notConnected();
  await wait(600);
  const state = decode(token);
  if (!state || state.route !== "code") return expired();
  // Real version: compare against the stored hash, enforce the expiry and a maximum of 5 attempts per code,
  // then mark the ClaimAttempt as CODE_VERIFIED.
  if (code !== DEMO_CODE)
    return {
      ok: false,
      field: "code",
      message: "That code isn't right. Check it and try again.",
    };
  return { ok: true, claimToken: encode({ route: "code", verified: true }) };
}

export async function resendClaimCode(token: string): Promise<ResendResult> {
  if (!demo()) return notConnected();
  await wait(400);
  if (decode(token)?.route !== "code") return expired();
  // Real version: limit to a few resends per hour, invalidate the previous code, send a new one.
  return { ok: true, demoHint: `Demo mode: the code is ${DEMO_CODE}.` };
}

/** Step 2b. "I can't access that contact": hand the claim to the department coordinator instead. */
export async function switchToManualReview(
  token: string,
): Promise<ClaimCodeResult> {
  if (!demo()) return notConnected();
  await wait(400);
  if (!decode(token)) return expired();
  return { ok: true, claimToken: encode({ route: "review", verified: false }) };
}

/** Review route only: ask for permission to upload the diploma. The file goes straight to private storage, not through this server. */
export async function createDiplomaUpload(
  token: string,
): Promise<DiplomaUploadResult> {
  if (!demo()) return notConnected();
  await wait(500);
  const state = decode(token);
  if (!state) return expired();
  if (state.route !== "review")
    return {
      ok: false,
      message: "A diploma isn't needed for this registration.",
    };
  // Real version: rate-limit uploads per claim, then create the ClaimDocument (scanStatus PENDING) and a presigned URL.
  const target = await createUploadTarget();
  return { ok: true, uploadId: target.uploadId, uploadUrl: target.uploadUrl };
}

/** Final step. Creates the account, either ready for email verification or waiting for a coordinator. */
export async function registerGraduate(
  values: RegisterSubmitValues,
): Promise<RegisterResult> {
  if (!demo()) return notConnected();
  await wait(1000);
  const state = decode(values.claimToken);
  if (!state) return expired();
  if (state.route === "code" && !state.verified)
    return {
      ok: false,
      field: "code",
      message: "Verify the code we sent before creating your account.",
    };
  if (state.route === "review") {
    if (!values.diplomaUploadId)
      return {
        ok: false,
        field: "diploma",
        message:
          "Upload your diploma or transcript so your coordinator can confirm it's you.",
      };
    if (values.diplomaConsent !== true)
      return {
        ok: false,
        field: "diplomaConsent",
        message: "Please agree to the upload to continue.",
      };
  }
  // Real version, in ONE database transaction:
  //  - re-load the Graduate from the claim and make sure it is still UNCLAIMED (a second claim must lose),
  //  - hash the password (argon2id or bcrypt), create the User, link it to the Graduate, store the consent,
  //  - code route:   User = PENDING_EMAIL_VERIFICATION, Graduate = CLAIMED (method CODE_EMAIL/CODE_SMS), send the link;
  //  - review route: User = PENDING_REVIEW, Graduate = PENDING_REVIEW, create a ClaimReview, attach the uploaded ClaimDocument (it must belong to this claim) and the optional note,
  //  - write an audit-log entry.
  return {
    ok: true,
    outcome: state.route === "review" ? "pending_review" : "verify_email",
  };
}
