import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";

/*
 * Server-side paging, searching and filtering for the coordinator tables. The browser only ever receives one page,
 * so a registry of thousands of graduates stays fast. The query lives in the URL (?page=2&q=santos&status=CLAIMED),
 * which makes every view linkable and keeps Back/Forward working.
 */

export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

export type SearchParams = Record<string, string | string[] | undefined>;

export type Page<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const text = z.preprocess(one, z.string().trim().max(100).optional().catch(undefined));
const pageSchema = z.preprocess(one, z.coerce.number().int().min(1).max(100_000).catch(1)).default(1);
const sizeSchema = z
  .preprocess(one, z.coerce.number().int().catch(DEFAULT_PAGE_SIZE))
  .transform((n) => ((PAGE_SIZES as readonly number[]).includes(n) ? n : DEFAULT_PAGE_SIZE))
  .default(DEFAULT_PAGE_SIZE);

/** Turn a page number that may be past the end (after filtering) into a valid one, and the matching skip/take. */
export function window(total: number, page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  return { pageCount, page: current, skip: (current - 1) * pageSize, take: pageSize };
}

/** Each word must match one of the fields, so "maria santos" finds Maria Santos and "2023 santos" works too. */
function words(q: string | undefined) {
  return (q ?? "").split(/\s+/).filter(Boolean).slice(0, 5);
}

/* ───────── graduates ───────── */

export const graduateQuerySchema = z.object({
  page: pageSchema,
  size: sizeSchema,
  q: text,
  department: text,
  year: z.preprocess(one, z.coerce.number().int().min(1950).max(2100).optional().catch(undefined)),
  status: z.preprocess(one, z.enum(["UNCLAIMED", "PENDING_REVIEW", "CLAIMED", "REVOKED"]).optional().catch(undefined)),
});
export type GraduateQuery = z.infer<typeof graduateQuerySchema>;

export function graduateWhere(base: Prisma.GraduateWhereInput, query: GraduateQuery): Prisma.GraduateWhereInput {
  return {
    AND: [
      base,
      query.department ? { departmentId: query.department } : {},
      query.year ? { graduationYear: query.year } : {},
      query.status ? { claimStatus: query.status } : {},
      ...words(query.q).map((w) => ({
        OR: [
          { firstName: { contains: w, mode: "insensitive" as const } },
          { lastName: { contains: w, mode: "insensitive" as const } },
          { studentNumber: { contains: w, mode: "insensitive" as const } },
          { program: { name: { contains: w, mode: "insensitive" as const } } },
        ],
      })),
    ],
  };
}

/* ───────── employment records ───────── */

export const EMPLOYMENT_STATUSES = [
  "EMPLOYED_LOCAL",
  "EMPLOYED_ABROAD",
  "SELF_EMPLOYED",
  "UNEMPLOYED_NEVER_EMPLOYED",
  "UNEMPLOYED_PREVIOUSLY_EMPLOYED",
] as const;

export const employmentQuerySchema = z.object({
  page: pageSchema,
  size: sizeSchema,
  q: text,
  status: z.preprocess(one, z.enum(EMPLOYMENT_STATUSES).optional().catch(undefined)),
  /** "all" includes past jobs; the default shows each graduate's current record only. */
  scope: z.preprocess(one, z.enum(["current", "all"]).catch("current")).default("current"),
});
export type EmploymentQuery = z.infer<typeof employmentQuerySchema>;

export function employmentWhere(
  base: Prisma.EmploymentRecordWhereInput,
  query: EmploymentQuery,
): Prisma.EmploymentRecordWhereInput {
  return {
    AND: [
      base,
      query.scope === "current" ? { isCurrent: true } : {},
      query.status ? { status: query.status } : {},
      ...words(query.q).map((w) => ({
        OR: [
          { employer: { contains: w, mode: "insensitive" as const } },
          { position: { contains: w, mode: "insensitive" as const } },
          { graduate: { firstName: { contains: w, mode: "insensitive" as const } } },
          { graduate: { lastName: { contains: w, mode: "insensitive" as const } } },
          { graduate: { studentNumber: { contains: w, mode: "insensitive" as const } } },
        ],
      })),
    ],
  };
}

/* ───────── survey assignments ───────── */

export const SURVEY_FILTERS = ["submitted", "in-progress", "not-started", "closed"] as const;

export const surveyQuerySchema = z.object({
  page: pageSchema,
  size: sizeSchema,
  q: text,
  status: z.preprocess(one, z.enum(SURVEY_FILTERS).optional().catch(undefined)),
});
export type SurveyQuery = z.infer<typeof surveyQuerySchema>;

/** Mirrors surveyStatusLabel(): past the closing date and not submitted means "Closed". */
export function surveyWhere(base: Prisma.SurveyAssignmentWhereInput, query: SurveyQuery, now: Date): Prisma.SurveyAssignmentWhereInput {
  const open = { status: { not: "CLOSED" as const }, survey: { closesAt: { gte: now } } };
  const status: Prisma.SurveyAssignmentWhereInput =
    query.status === "submitted"
      ? { status: "SUBMITTED" }
      : query.status === "in-progress"
        ? { ...open, status: "IN_PROGRESS" }
        : query.status === "not-started"
          ? { ...open, status: "NOT_STARTED" }
          : query.status === "closed"
            ? { status: { not: "SUBMITTED" }, OR: [{ status: "CLOSED" }, { survey: { closesAt: { lt: now } } }] }
            : {};
  return {
    AND: [
      base,
      status,
      ...words(query.q).map((w) => ({
        OR: [
          { graduate: { firstName: { contains: w, mode: "insensitive" as const } } },
          { graduate: { lastName: { contains: w, mode: "insensitive" as const } } },
          { graduate: { studentNumber: { contains: w, mode: "insensitive" as const } } },
          { survey: { title: { contains: w, mode: "insensitive" as const } } },
        ],
      })),
    ],
  };
}

/** Read a page's searchParams into a validated query. Anything malformed falls back to the default. */
export function parseQuery<S extends z.ZodTypeAny>(schema: S, params: SearchParams): z.infer<S> {
  return schema.parse(params);
}
