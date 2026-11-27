import type { Metadata } from "next"
import { Suspense } from "react"
import { SurveysManagementView } from "@/components/graduate/department-surveys-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Tracer Surveys | Department Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SurveysManagementView />
    </Suspense>
  )
}