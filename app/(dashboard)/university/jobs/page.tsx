import type { Metadata } from "next"
import { Suspense } from "react"
import { JobsManager } from "@/components/coordinator/jobs-manager"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getUniversityJobsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Job opportunities | University Coordinator" }

async function JobsContent() {
  return <JobsManager role="university" initialData={await getUniversityJobsAction()} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsContent />
    </Suspense>
  )
}
