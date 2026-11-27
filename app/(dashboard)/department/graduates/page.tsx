import type { Metadata } from "next"
import { Suspense } from "react"
import { GraduatesView } from "@/components/graduate/department-graduates-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Graduates | Department Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GraduatesView />
    </Suspense>
  )
}