import "server-only";
import { z } from "zod";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { parseCsv } from "@/lib/format/csv";

/**
 * Bulk import of graduate records from the registrar's CSV. Imported records are UNCLAIMED: each graduate later
 * claims theirs at /register, and their department coordinator approves the claim.
 *
 * Columns (header row required, any order, case and spaces ignored):
 *   studentNumber, firstName, lastName, graduationYear, department, program, major, email, phone
 */

export const IMPORT_COLUMNS = [
  "studentNumber",
  "firstName",
  "lastName",
  "graduationYear",
  "department",
  "program",
  "major",
  "email",
  "phone",
] as const;
const REQUIRED = ["studentNumber", "firstName", "lastName", "graduationYear", "department", "program"] as const;

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 5000;

export type ImportRow = {
  line: number; // line in the file, so the registrar can find it
  studentNumber: string;
  fullName: string;
  department: string;
  program: string;
  graduationYear: string;
  action: "create" | "update" | "skip";
  /** Why it is skipped, or what will change. */
  note?: string;
  errors: string[];
};

export type ImportPreview = {
  rows: ImportRow[];
  counts: { create: number; update: number; skip: number; errors: number };
  /** Programs that don't exist yet and will be created under their department. */
  newPrograms: string[];
};

export type PreviewResult = { ok: true; preview: ImportPreview } | { ok: false; message: string };
export type CommitResult =
  | { ok: true; created: number; updated: number; skipped: number }
  | { ok: false; message: string; preview?: ImportPreview };

const thisYear = new Date().getFullYear();
const rowSchema = z.object({
  studentNumber: z
    .string()
    .trim()
    .min(1, "Student number is required")
    .max(30, "Student number is too long")
    .regex(/^[A-Za-z0-9-]+$/, "Student number may only contain letters, digits and dashes"),
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  graduationYear: z.coerce
    .number({ message: "Graduation year must be a number" })
    .int("Graduation year must be a whole number")
    .min(1950, "Graduation year looks wrong")
    .max(thisYear + 1, "Graduation year is in the future"),
  department: z.string().trim().min(1, "Department is required"),
  program: z.string().trim().min(1, "Program is required").max(150),
  major: z.string().trim().max(150).optional(),
  email: z.union([z.literal(""), z.email("Email isn't valid")]).optional(),
  phone: z
    .union([z.literal(""), z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Phone number isn't valid")])
    .optional(),
});
type CleanRow = z.infer<typeof rowSchema>;

const normalize = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");
const HEADER_ALIASES: Record<string, (typeof IMPORT_COLUMNS)[number]> = Object.fromEntries([
  ...IMPORT_COLUMNS.map((c) => [normalize(c), c]),
  ["studentno", "studentNumber"],
  ["studentid", "studentNumber"],
  ["yeargraduated", "graduationYear"],
  ["emailaddress", "email"],
  ["mobile", "phone"],
  ["mobilenumber", "phone"],
  ["contactnumber", "phone"],
]);

type Analysis =
  | { ok: false; message: string }
  | { ok: true; preview: ImportPreview; valid: { line: number; row: CleanRow; departmentId: string; action: "create" | "update" }[] };

/** Parse and check the whole file against the database. Used by both the preview and the commit. */
async function analyse(csv: string): Promise<Analysis> {
  if (csv.length > MAX_IMPORT_BYTES) return { ok: false, message: "The file is larger than 2 MB. Split it into smaller files." };
  const table = parseCsv(csv);
  if (table.length < 2) return { ok: false, message: "The file needs a header row and at least one graduate." };
  if (table.length - 1 > MAX_IMPORT_ROWS)
    return { ok: false, message: `Import at most ${MAX_IMPORT_ROWS} graduates at a time. Split the file and try again.` };

  const header = table[0].map((h) => HEADER_ALIASES[normalize(h)]);
  const missing = REQUIRED.filter((c) => !header.includes(c));
  if (missing.length)
    return {
      ok: false,
      message: `The header row is missing: ${missing.join(", ")}. Expected columns: ${IMPORT_COLUMNS.join(", ")}.`,
    };

  const [departments, programs] = await Promise.all([
    prisma.department.findMany({ select: { id: true, name: true, active: true } }),
    prisma.program.findMany({ select: { name: true, departmentId: true } }),
  ]);
  const deptByName = new Map(departments.map((d) => [d.name.toLowerCase(), d]));
  const programKeys = new Set(programs.map((p) => `${p.departmentId}|${p.name.toLowerCase()}`));

  // Parse every row first, so one query can fetch the existing records.
  const parsed = table.slice(1).map((cells, i) => {
    const raw: Record<string, string> = {};
    header.forEach((col, c) => {
      if (col) raw[col] = (cells[c] ?? "").trim();
    });
    return { line: i + 2, raw, result: rowSchema.safeParse(raw) };
  });

  const numbers = parsed.map((p) => (p.raw.studentNumber ?? "").toUpperCase()).filter(Boolean);
  const existing = new Map(
    (
      await prisma.graduate.findMany({
        where: { studentNumber: { in: numbers } },
        select: { studentNumber: true, claimStatus: true, departmentId: true },
      })
    ).map((g) => [g.studentNumber.toUpperCase(), g]),
  );

  const seen = new Map<string, number>();
  const newPrograms = new Set<string>();
  const rows: ImportRow[] = [];
  const valid: { line: number; row: CleanRow; departmentId: string; action: "create" | "update" }[] = [];

  for (const { line, raw, result } of parsed) {
    const errors: string[] = result.success ? [] : [...new Set(result.error.issues.map((i) => i.message))];
    const sn = (raw.studentNumber ?? "").toUpperCase();
    const dept = deptByName.get((raw.department ?? "").toLowerCase());

    if (raw.department && !dept) errors.push(`Department "${raw.department}" doesn't exist. Add it on the Departments page first.`);
    else if (dept && !dept.active) errors.push(`Department "${dept.name}" is inactive.`);
    if (sn && seen.has(sn)) errors.push(`Student number also appears on line ${seen.get(sn)}.`);
    if (sn) seen.set(sn, line);

    const current = existing.get(sn);
    let action: ImportRow["action"] = current ? "update" : "create";
    let note: string | undefined;
    if (current && current.claimStatus !== "UNCLAIMED") {
      action = "skip";
      note = "Already claimed by a graduate; their record is left unchanged.";
    } else if (current && dept && current.departmentId !== dept.id) note = "Moves to another department.";

    rows.push({
      line,
      studentNumber: sn || "—",
      fullName: `${raw.firstName ?? ""} ${raw.lastName ?? ""}`.trim() || "—",
      department: dept?.name ?? raw.department ?? "—",
      program: raw.program ?? "—",
      graduationYear: raw.graduationYear ?? "—",
      action,
      note,
      errors,
    });

    if (!errors.length && result.success && dept && action !== "skip") {
      valid.push({ line, row: { ...result.data, studentNumber: sn }, departmentId: dept.id, action });
      if (!programKeys.has(`${dept.id}|${result.data.program.toLowerCase()}`))
        newPrograms.add(`${result.data.program} (${dept.name})`);
    }
  }

  const withErrors = rows.filter((r) => r.errors.length).length;
  return {
    ok: true,
    valid,
    preview: {
      rows,
      newPrograms: [...newPrograms].sort(),
      counts: {
        create: rows.filter((r) => !r.errors.length && r.action === "create").length,
        update: rows.filter((r) => !r.errors.length && r.action === "update").length,
        skip: rows.filter((r) => !r.errors.length && r.action === "skip").length,
        errors: withErrors,
      },
    },
  };
}

/** Check a file and show what would happen. Nothing is saved. */
export async function previewGraduateImport(csv: string): Promise<PreviewResult> {
  await requireUniversityCoordinator();
  try {
    const result = await analyse(csv);
    return result.ok ? { ok: true, preview: result.preview } : result;
  } catch (error) {
    console.error("[university] import preview failed", error);
    return { ok: false, message: "We couldn't read that file. Check that it's a CSV and try again." };
  }
}

/**
 * Save the file. It is checked again here (the preview in the browser is never trusted), and nothing is saved
 * unless every row is valid: a half-imported file is harder to fix than a rejected one.
 */
export async function commitGraduateImport(csv: string): Promise<CommitResult> {
  const me = await requireUniversityCoordinator();
  try {
    const result = await analyse(csv);
    if (!result.ok) return result;
    if (result.preview.counts.errors)
      return { ok: false, message: "Fix the rows with errors, then upload the file again.", preview: result.preview };

    const { valid } = result;
    await prisma.$transaction(
      async (tx) => {
        // Programs: find or create each (department, name) once.
        const programIds = new Map<string, string>();
        for (const { row, departmentId } of valid) {
          const key = `${departmentId}|${row.program.toLowerCase()}`;
          if (programIds.has(key)) continue;
          const found = await tx.program.findFirst({
            where: { departmentId, name: { equals: row.program, mode: "insensitive" } },
            select: { id: true },
          });
          programIds.set(
            key,
            found?.id ?? (await tx.program.create({ data: { departmentId, name: row.program }, select: { id: true } })).id,
          );
        }

        const record = (r: CleanRow, departmentId: string) => ({
          firstName: r.firstName,
          lastName: r.lastName,
          graduationYear: r.graduationYear,
          major: r.major || null,
          departmentId,
          programId: programIds.get(`${departmentId}|${r.program.toLowerCase()}`)!,
          recordEmail: r.email ? r.email.toLowerCase() : null,
          recordPhone: r.phone || null,
        });

        const creates = valid.filter((v) => v.action === "create");
        if (creates.length)
          await tx.graduate.createMany({
            data: creates.map(({ row, departmentId }) => ({ studentNumber: row.studentNumber, ...record(row, departmentId) })),
          });

        for (const { row, departmentId } of valid.filter((v) => v.action === "update")) {
          // claimStatus in the filter: if the graduate claimed it since the preview, leave it alone.
          await tx.graduate.updateMany({
            where: { studentNumber: row.studentNumber, claimStatus: "UNCLAIMED" },
            data: record(row, departmentId),
          });
        }

        await tx.auditLog.create({
          data: {
            actorId: me.userId,
            action: "graduates.imported",
            entity: "Graduate",
            meta: { created: creates.length, updated: valid.length - creates.length, skipped: result.preview.counts.skip },
          },
        });
      },
      { timeout: 120_000 },
    );

    return {
      ok: true,
      created: result.preview.counts.create,
      updated: result.preview.counts.update,
      skipped: result.preview.counts.skip,
    };
  } catch (error) {
    console.error("[university] import commit failed", error);
    return { ok: false, message: "The import failed and nothing was saved. Please try again." };
  }
}
