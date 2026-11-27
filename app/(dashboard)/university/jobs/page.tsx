import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversityJobsManagementClient } from "@/components/graduate/university-jobs-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getUniversityJobsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Job Opportunities | University Coordinator" }

async function JobsContent() {
  const result = await getUniversityJobsAction()
  return <UniversityJobsManagementClient initialData={result} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsContent />
    </Suspense>
  )
}