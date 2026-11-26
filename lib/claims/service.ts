import "server-only";
import type { z } from "zod";
import type { decideClaimSchema } from "./schemas";

const demo = () => process.env.AUTH_DEMO === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

import { createViewUrl } from "@/lib/uploads/diploma-storage";

export type DecideResult = { ok: true } | { ok: false; message: string };
export type DiplomaViewResult =
  | { ok: true; url: string | null }
  | { ok: false; message: string };

/** Opens one diploma for the coordinator. Demo: no file exists, so the url is null and the screen explains that. */
export async function getDiplomaView(
  _claimId: string,
): Promise<DiplomaViewResult> {
  if (!demo())
    return {
      ok: false,
      message:
        "Not connected to the database yet. Set AUTH_DEMO=true in .env.local to preview the flow.",
    };
  await wait(300);
  // Real version: authenticate, require DEPARTMENT_COORDINATOR, check the claim belongs to THIS coordinator's department
  // (otherwise answer "not found"), make sure the document is scanned CLEAN and not deleted, write the audit-log entry
  // "claim.document.viewed", then return createViewUrl(documentId): a private link that expires in about 2 minutes.
  return { ok: true, url: await createViewUrl("demo") };
}

export async function decideClaim(
  _input: z.infer<typeof decideClaimSchema>,
): Promise<DecideResult> {
  if (!demo())
    return {
      ok: false,
      message:
        "Not connected to the database yet. Set AUTH_DEMO=true in .env.local to preview the flow.",
    };
  await wait(500);
  // Real version, in one transaction. FIRST authenticate and authorize:
  //  - require a session with role DEPARTMENT_COORDINATOR (or UNIVERSITY_COORDINATOR),
  //  - load the claim and check the graduate's department is the coordinator's department (otherwise return "not found"),
  //    so changing the claim id in the request can never reach another department's records.
  // Then:
  //  - approve: Graduate.claimStatus = CLAIMED (method COORDINATOR_REVIEW, verifiedBy = this coordinator),
  //             User.status = PENDING_EMAIL_VERIFICATION, send the verification link and an "approved" email;
  //  - reject:  Graduate.claimStatus = UNCLAIMED, User.status = DISABLED, send the reason by email;
  //  - ClaimReview = APPROVED/REJECTED with decidedBy, decidedAt and the note, and write an audit-log entry,
  //  - set ClaimDocument.deleteAfter = now + DIPLOMA_RETENTION_DAYS (the daily purge job deletes the file after that).
  return { ok: true };
}
