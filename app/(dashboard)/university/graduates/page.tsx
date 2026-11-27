import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversityGraduatesView } from "@/components/graduate/university-graduates-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Graduates | University Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UniversityGraduatesView />
    </Suspense>
  )
}