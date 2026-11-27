import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversityDepartmentsView } from "@/components/graduate/university-departments-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Departments | University Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UniversityDepartmentsView />
    </Suspense>
  )
}