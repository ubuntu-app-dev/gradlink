import type { Metadata } from "next"
import { Suspense } from "react"
import { JobsManager } from "@/components/coordinator/jobs-manager"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getDepartmentJobsAction } from "@/lib/department/department-actions"

export const metadata: Metadata = { title: "Job opportunities | Department Coordinator" }

async function JobsContent() {
  return <JobsManager role="department" initialData={await getDepartmentJobsAction()} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsContent />
    </Suspense>
  )
}
