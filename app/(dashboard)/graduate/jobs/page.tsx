import type { Metadata } from "next"
import { Suspense } from "react"
import { JobsView } from "@/components/graduate/activity-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Job opportunities | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsView />
    </Suspense>
  )
}
