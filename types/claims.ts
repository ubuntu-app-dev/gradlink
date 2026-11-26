/** A graduate who asked for coordinator review because the registrar has no usable contact for them. */
export type PendingClaim = {
  id: string;
  submittedAt: string;
  student: {
    studentNumber: string;
    fullName: string;
    program: string;
    graduationYear: number;
  };
  /** Masked contact the registrar holds, or null when there is none. */
  recordContact: string | null;
  requestedEmail: string;
  /** The diploma or transcript the graduate uploaded. The file itself stays in private storage. */
  diploma: { fileName: string; sizeLabel: string } | null;
  /** Optional extra note from the graduate. May be empty. */
  evidenceNote: string;
};

export type ClaimDecision = "approve" | "reject";
