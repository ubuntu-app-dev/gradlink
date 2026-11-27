import type { Metadata } from "next"
import { Suspense } from "react"
import { SurveysManagementView } from "@/components/graduate/department-surveys-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import type { SearchParams } from "@/lib/coordinator/list-query"

export const metadata: Metadata = { title: "Tracer surveys | Department Coordinator" }

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SurveysManagementView searchParams={searchParams} />
    </Suspense>
  )
}
