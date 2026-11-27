import { z } from "zod";

/** Server-side checks for job postings and announcements. The forms check too, but only these are trusted. */

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const jobInputSchema = z.object({
  title: text("Title", 150),
  company: text("Company", 150),
  location: text("Location", 150),
  industry: text("Industry", 100),
  applyUrl: z.url({ protocol: /^https?$/, message: "Enter a full link, starting with https://" }).max(500),
});
export type JobInput = z.infer<typeof jobInputSchema>;
export const jobUpdateSchema = jobInputSchema.partial();

/** publishedAt: ISO string = publish then (now or future), null = draft. */
export const announcementInputSchema = z.object({
  title: text("Title", 200),
  body: text("Body", 10_000),
  publishedAt: z.iso.datetime({ offset: true }).nullable().optional(),
});
export const announcementUpdateSchema = announcementInputSchema.partial();

export const reviewDecisionSchema = z
  .object({
    id: z.string().min(1).max(64),
    kind: z.enum(["job", "announcement"]),
    decision: z.enum(["approve", "reject"]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.decision === "approve" || (d.note && d.note.length > 0), {
    message: "Give a reason so the department coordinator knows what to fix.",
    path: ["note"],
  });

export const idSchema = z.string().min(1).max(64);

/** First validation message, for the simple { ok: false, message } results these screens use. */
export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the details and try again.";
}
