import type { Metadata } from "next"
import { Suspense } from "react"
import { EmploymentHistoryView } from "@/components/graduate/employment-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Employment history | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EmploymentHistoryView />
    </Suspense>
  )
}
