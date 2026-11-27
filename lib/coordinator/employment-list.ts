import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { employmentWhere, window, type EmploymentQuery, type Page } from "./list-query";

export type EmploymentRecordView = {
  id: string;
  graduateId: string;
  graduateName: string;
  studentNumber: string;
  program: string;
  graduationYear: number;
  status: string;
  employer: string | null;
  position: string | null;
  industry: string | undefined;
  employmentType: string | null;
  startDate: string;
  endedAt: string | undefined;
  isCurrent: boolean;
  verification: string;
  verifiedAt: string | undefined;
  updatedAt: string;
  createdAt: string;
};

export type EmploymentPage = Page<EmploymentRecordView> & { scopeTotal: number };

/** One page of employment records within `scope` (whole university or one department). Current jobs first. */
export async function listEmployment(scope: Prisma.EmploymentRecordWhereInput, query: EmploymentQuery): Promise<EmploymentPage> {
  const where = employmentWhere(scope, query);
  const [total, scopeTotal] = await Promise.all([
    prisma.employmentRecord.count({ where }),
    prisma.employmentRecord.count({ where: scope }),
  ]);
  const { page, pageCount, skip, take } = window(total, query.page, query.size);

  const records = await prisma.employmentRecord.findMany({
    where,
    skip,
    take,
    orderBy: [{ isCurrent: "desc" }, { graduate: { lastName: "asc" } }, { createdAt: "desc" }],
    include: {
      graduate: {
        select: {
          firstName: true,
          lastName: true,
          studentNumber: true,
          graduationYear: true,
          program: { select: { name: true } },
        },
      },
    },
  });

  return {
    rows: records.map((r) => ({
      id: r.id,
      graduateId: r.graduateId,
      graduateName: `${r.graduate.firstName} ${r.graduate.lastName}`,
      studentNumber: r.graduate.studentNumber,
      program: r.graduate.program.name,
      graduationYear: r.graduate.graduationYear,
      status: r.status,
      employer: r.employer,
      position: r.position,
      industry: r.industry ?? undefined,
      employmentType: r.employmentType,
      startDate: (r.dateHired ?? r.createdAt).toISOString(),
      endedAt: r.endedAt?.toISOString() ?? undefined,
      isCurrent: r.isCurrent,
      verification: r.verification,
      verifiedAt: r.verifiedAt?.toISOString() ?? undefined,
      updatedAt: r.updatedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize: query.size,
    pageCount,
    scopeTotal,
  };
}
