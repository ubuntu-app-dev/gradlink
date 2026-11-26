import type { Metadata } from "next"
import { Suspense } from "react"
import { EmploymentView } from "@/components/graduate/employment-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Employment information | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EmploymentView />
    </Suspense>
  )
}
