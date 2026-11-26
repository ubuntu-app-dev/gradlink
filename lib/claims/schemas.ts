import { z } from "zod";

export const openDiplomaSchema = z.object({
  claimId: z.string().min(1, "Missing claim"),
});

export const decideClaimSchema = z
  .object({
    claimId: z.string().min(1, "Missing claim"),
    decision: z.enum(["approve", "reject"]),
    note: z.string().trim().max(500, "Keep it under 500 characters").optional(),
  })
  .refine((d) => d.decision === "approve" || (d.note?.length ?? 0) >= 5, {
    message: "Give a short reason, so the graduate knows what to do next.",
    path: ["note"],
  });
