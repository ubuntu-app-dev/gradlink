import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ClaimStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { graduateWhere, window, type GraduateQuery, type Page } from "./list-query";

export type GraduateRow = {
  id: string;
  studentNumber: string;
  fullName: string;
  department: string;
  program: string;
  major: string | null;
  graduationYear: number;
  claimStatus: ClaimStatus;
  /** The graduate's sign-in email once they have an account; otherwise the registrar's email on file. */
  email: string | null;
  contactNumber: string | null;
  /** Current employment status code (EMPLOYED_LOCAL…), or null when nothing is on file. */
  employment: string | null;
};

export type GraduatesPage = Page<GraduateRow> & {
  /** Choices for the filter menus, from the whole scope (not just this page). */
  facets: { departments: { id: string; name: string }[]; years: number[] };
  /** Total in scope before filters, for "12 of 340". */
  scopeTotal: number;
};

/** One page of graduates within `scope` (the whole university, or one department). */
export async function listGraduates(scope: Prisma.GraduateWhereInput, query: GraduateQuery): Promise<GraduatesPage> {
  const where = graduateWhere(scope, query);
  const [total, scopeTotal, years, departments] = await Promise.all([
    prisma.graduate.count({ where }),
    prisma.graduate.count({ where: scope }),
    prisma.graduate.findMany({ where: scope, distinct: ["graduationYear"], select: { graduationYear: true }, orderBy: { graduationYear: "desc" } }),
    prisma.department.findMany({ where: { graduates: { some: scope } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const { page, pageCount, skip, take } = window(total, query.page, query.size);

  const graduates = await prisma.graduate.findMany({
    where,
    skip,
    take,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { studentNumber: "asc" }],
    select: {
      id: true,
      studentNumber: true,
      firstName: true,
      lastName: true,
      major: true,
      graduationYear: true,
      claimStatus: true,
      recordEmail: true,
      recordPhone: true,
      program: { select: { name: true } },
      department: { select: { name: true } },
      user: { select: { email: true } },
      profile: { select: { contactNumber: true } },
      employmentRecords: { where: { isCurrent: true }, select: { status: true }, take: 1 },
    },
  });

  return {
    rows: graduates.map((g) => ({
      id: g.id,
      studentNumber: g.studentNumber,
      fullName: `${g.firstName} ${g.lastName}`,
      department: g.department.name,
      program: g.program.name,
      major: g.major,
      graduationYear: g.graduationYear,
      claimStatus: g.claimStatus,
      email: g.user?.email ?? g.recordEmail,
      contactNumber: g.profile?.contactNumber ?? g.recordPhone,
      employment: g.employmentRecords[0]?.status ?? null,
    })),
    total,
    page,
    pageSize: query.size,
    pageCount,
    scopeTotal,
    facets: { departments, years: years.map((y) => y.graduationYear) },
  };
}
