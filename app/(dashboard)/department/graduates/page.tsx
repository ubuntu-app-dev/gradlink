import type { Metadata } from "next"
import { Suspense } from "react"
import { GraduatesView } from "@/components/graduate/department-graduates-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import type { SearchParams } from "@/lib/coordinator/list-query"

export const metadata: Metadata = { title: "Graduates | Department Coordinator" }

export default function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GraduatesView searchParams={searchParams} />
    </Suspense>
  )
}
