import { getUniversityEmploymentReports } from "@/lib/university/university-employment-service"
import { employmentQuerySchema, parseQuery, type SearchParams } from "@/lib/coordinator/list-query"
import { EmploymentRecords } from "@/components/dashboard/employment-records"
import { LoadNotice, PageHeader } from "./page-header"

export async function EmploymentReportsView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const result = await getUniversityEmploymentReports(parseQuery(employmentQuerySchema, await searchParams))
  return (
    <>
      <PageHeader eyebrow="Reports" title="Employment" description="Where graduates across the university are working, from their own reports and tracer surveys." />
      {result.ok ? <EmploymentRecords data={result.data} emptyText="Records appear as graduates report their employment or answer a tracer survey." /> : <LoadNotice message={result.message} />}
    </>
  )
}
