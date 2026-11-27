"use server";

import type { ZodError } from "zod";
import type {
  AuthResult,
  ClaimCodeResult,
  ClaimStartResult,
  DiplomaUploadResult,
  RegisterResult,
  ResendResult,
} from "@/types/auth";
import {
  claimCodeSchema,
  claimTokenSchema,
  coordinatorLoginSchema,
  diplomaUploadRequestSchema,
  graduateLoginSchema,
  recordLookupSchema,
  registerSubmitSchema,
} from "./schemas";
import { redirect } from "next/navigation";
import { destroySession } from "./session";
import * as service from "./service";

/* Server actions always re-validate: the browser's checks are a convenience, never the protection. */

const fail = (error: ZodError) => {
  const issue = error.issues[0];
  const field = typeof issue?.path[0] === "string" ? issue.path[0] : undefined;
  return {
    ok: false as const,
    message: issue?.message ?? "Check the highlighted fields and try again.",
    field,
  };
};

export async function loginGraduateAction(input: unknown): Promise<AuthResult> {
  const parsed = graduateLoginSchema.safeParse(input);
  return parsed.success
    ? service.signInGraduate(parsed.data)
    : fail(parsed.error);
}

export async function loginCoordinatorAction(
  input: unknown,
): Promise<AuthResult> {
  const parsed = coordinatorLoginSchema.safeParse(input);
  return parsed.success
    ? service.signInCoordinator(parsed.data)
    : fail(parsed.error);
}

export async function startClaimAction(
  input: unknown,
): Promise<ClaimStartResult> {
  const parsed = recordLookupSchema.safeParse(input);
  return parsed.success ? service.startClaim(parsed.data) : fail(parsed.error);
}

export async function verifyClaimCodeAction(
  input: unknown,
): Promise<ClaimCodeResult> {
  const parsed = claimCodeSchema.safeParse(input);
  return parsed.success
    ? service.verifyClaimCode()
    : fail(parsed.error);
}

export async function resendClaimCodeAction(
  input: unknown,
): Promise<ResendResult> {
  const parsed = claimTokenSchema.safeParse(input);
  return parsed.success
    ? service.resendClaimCode()
    : fail(parsed.error);
}

export async function requestManualReviewAction(
  input: unknown,
): Promise<ClaimCodeResult> {
  const parsed = claimTokenSchema.safeParse(input);
  return parsed.success
    ? service.switchToManualReview(parsed.data.claimToken)
    : fail(parsed.error);
}

export async function createDiplomaUploadAction(
  input: unknown,
): Promise<DiplomaUploadResult> {
  const parsed = diplomaUploadRequestSchema.safeParse(input);
  return parsed.success
    ? service.createDiplomaUpload(parsed.data.claimToken)
    : fail(parsed.error);
}

export async function registerGraduateAction(
  input: unknown,
): Promise<RegisterResult> {
  const parsed = registerSubmitSchema.safeParse(input);
  return parsed.success
    ? service.registerGraduate(parsed.data)
    : fail(parsed.error);
}

/** Ends a coordinator's session on this device and returns to the coordinator sign-in page. */
export async function coordinatorSignOutAction() {
  await destroySession();
  redirect("/coordinator/login");
}
