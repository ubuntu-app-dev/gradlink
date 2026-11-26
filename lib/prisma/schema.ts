import { z } from "zod";
import { DIPLOMA_MAX_BYTES, DIPLOMA_TYPES } from "@/lib/uploads/diploma-rules";

/* One set of schemas, shared by the forms (client) and the server actions, so the rules cannot drift apart. */

const email = z
  .string()
  .trim()
  .min(1, "Enter your email")
  .email("Enter a valid email address");
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Z]/, "Add an uppercase letter")
  .regex(/[0-9]/, "Add a number");
const consent = z
  .boolean()
  .refine((v) => v === true, "You need to agree to continue");
const claimToken = z
  .string()
  .min(1, "Your session expired. Please start again.");
const passwordsMatch = {
  message: "Passwords do not match",
  path: ["confirmPassword"],
};

/* ── Sign-in ── */
export const graduateLoginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});
export const coordinatorLoginSchema = graduateLoginSchema;

/* ── Registration, step 1: find the record ── */
export const recordLookupSchema = z.object({
  studentNumber: z
    .string()
    .trim()
    .min(4, "Enter your student number")
    .max(20, "That student number is too long")
    .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and hyphens only"),
  lastName: z
    .string()
    .trim()
    .min(1, "Enter your last name")
    .max(60, "That name is too long"),
  graduationYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a 4-digit year")
    .refine(
      (y) => Number(y) >= 1969 && Number(y) <= new Date().getFullYear(),
      "Enter a valid graduation year",
    ),
});

/* ── Registration, step 2: prove it is theirs ── */
export const claimTokenSchema = z.object({ claimToken });
export const claimCodeSchema = z.object({
  claimToken,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});
export const evidenceNoteSchema = z
  .string()
  .trim()
  .max(500, "Keep it under 500 characters");

/* Asking for permission to upload the diploma (review route only). The file itself goes straight to storage. */
export const diplomaUploadRequestSchema = z.object({
  claimToken,
  fileName: z
    .string()
    .trim()
    .min(1, "Choose a file")
    .max(200, "That file name is too long"),
  mimeType: z.enum(DIPLOMA_TYPES, {
    message: "Upload a PDF, JPG or PNG file.",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("That file is empty.")
    .max(DIPLOMA_MAX_BYTES, "That file is too large. The limit is 5 MB."),
});

/* ── Registration, whole form (client side). The code and the note are checked in their own step, so here they are plain text. ── */
export const graduateRegisterSchema = z
  .object({
    ...recordLookupSchema.shape,
    code: z.string(),
    evidenceNote: z.string(),
    diplomaConsent: z.boolean(),
    email,
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
    consent,
  })
  .refine((d) => d.password === d.confirmPassword, passwordsMatch);

/* ── Registration, final submit (server side). The record is identified by the claim token, never by form fields. ── */
export const registerSubmitSchema = z
  .object({
    claimToken,
    email,
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
    consent,
    evidenceNote: z
      .string()
      .trim()
      .max(500, "Keep it under 500 characters")
      .optional(),
    diplomaUploadId: z.string().min(1).max(100).optional(),
    diplomaConsent: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, passwordsMatch);

export type GraduateLoginValues = z.infer<typeof graduateLoginSchema>;
export type CoordinatorLoginValues = z.infer<typeof coordinatorLoginSchema>;
export type RecordLookupValues = z.infer<typeof recordLookupSchema>;
export type GraduateRegisterValues = z.infer<typeof graduateRegisterSchema>;
export type DiplomaUploadRequest = z.infer<typeof diplomaUploadRequestSchema>;
export type RegisterSubmitValues = z.infer<typeof registerSubmitSchema>;
