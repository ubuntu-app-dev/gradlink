import type { Metadata } from "next"
import { Suspense } from "react"
import { EmploymentReportsView } from "@/components/graduate/department-employment-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import type { SearchParams } from "@/lib/coordinator/list-query"

export const metadata: Metadata = { title: "Employment | Department Coordinator" }

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EmploymentReportsView searchParams={searchParams} />
    </Suspense>
  )
}
