import type { Metadata } from "next"
import { Suspense } from "react"
import { EmploymentReportsView } from "@/components/graduate/department-employment-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Employment Reports | Department Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EmploymentReportsView />
    </Suspense>
  )
}