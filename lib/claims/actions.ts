"use server";

import { decideClaimSchema, openDiplomaSchema } from "./schemas";
import * as service from "./service";
import type { DecideResult, DiplomaViewResult } from "./service";

export async function openDiplomaAction(
  input: unknown,
): Promise<DiplomaViewResult> {
  const parsed = openDiplomaSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Missing claim." };
  return service.getDiplomaView(parsed.data.claimId);
}

export async function decideClaimAction(input: unknown): Promise<DecideResult> {
  const parsed = decideClaimSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Check the details and try again.",
    };
  return service.decideClaim(parsed.data);
}
