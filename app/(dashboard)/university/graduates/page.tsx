import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversityGraduatesView } from "@/components/graduate/university-graduates-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import type { SearchParams } from "@/lib/coordinator/list-query"

export const metadata: Metadata = { title: "Graduates | University Coordinator" }

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UniversityGraduatesView searchParams={searchParams} />
    </Suspense>
  )
}
