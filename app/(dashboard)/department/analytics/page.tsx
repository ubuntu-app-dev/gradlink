import type { Metadata } from "next"
import { Suspense } from "react"
import { AnalyticsView } from "@/components/graduate/department-analytics-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Analytics | Department Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnalyticsView />
    </Suspense>
  )
}