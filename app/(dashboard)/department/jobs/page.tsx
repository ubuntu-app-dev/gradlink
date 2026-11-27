import type { Metadata } from "next"
import { Suspense } from "react"
import { JobsManagementClient } from "@/components/graduate/department-jobs-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getDepartmentJobsAction } from "@/lib/department/department-actions"

export const metadata: Metadata = { title: "Job Opportunities | Department Coordinator" }

async function JobsContent() {
  const result = await getDepartmentJobsAction()
  return <JobsManagementClient initialData={result} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsContent />
    </Suspense>
  )
}