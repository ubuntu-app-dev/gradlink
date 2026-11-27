import type { Metadata } from "next"
import { Suspense } from "react"
import { AnalyticsView } from "@/components/graduate/university-analytics-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Analytics | University Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnalyticsView />
    </Suspense>
  )
}