type Fail = {
  ok: false;
  message: string;
  /** Name of the form field the message belongs to, when there is one. */ field?: string;
};

/** Sign-in. */
export type AuthResult = { ok: true; redirectTo?: string } | Fail;

/** Step 1 of registration: the record was matched, and the person must now prove it is theirs. */
export type ClaimStartResult =
  | {
      ok: true;
      claimToken: string;
      route: "code";
      channel: "email" | "sms";
      maskedContact: string;
      demoHint?: string;
    }
  | { ok: true; claimToken: string; route: "review" }
  | Fail;

/** Step 2: the code was right (or the person switched to coordinator review). */
export type ClaimCodeResult = { ok: true; claimToken: string } | Fail;
export type ResendResult = { ok: true; demoHint?: string } | Fail;

/** The browser may upload straight to storage when `uploadUrl` is set; in demo mode it is null and the upload is skipped. */
export type DiplomaUploadResult =
  | { ok: true; uploadId: string; uploadUrl: string | null }
  | Fail;

/** Final step: "verify_email" means the account exists; "pending_review" means a coordinator must approve it first. */
export type RegisterResult =
  | { ok: true; outcome: "verify_email" | "pending_review" }
  | Fail;
