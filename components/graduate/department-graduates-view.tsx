import { getDepartmentGraduates } from "@/lib/department/department-graduates-service"
import { graduateQuerySchema, parseQuery, type SearchParams } from "@/lib/coordinator/list-query"
import { GraduatesTable } from "@/components/dashboard/graduates-table"
import { LoadNotice, PageHeader } from "./page-header"

export async function GraduatesView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const result = await getDepartmentGraduates(parseQuery(graduateQuerySchema, await searchParams))
  return (
    <>
      <PageHeader eyebrow="Records" title="Graduates" description="Every graduate record in your department, and whether they have claimed their account." />
      {result.ok ? (
        <GraduatesTable data={result.data} emptyText="The university coordinator imports graduate records from the registrar. They'll appear here once imported." />
      ) : (
        <LoadNotice message={result.message} />
      )}
    </>
  )
}
