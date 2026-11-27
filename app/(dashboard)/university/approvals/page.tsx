import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { ApprovalsView } from "@/components/graduate/university-approvals-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getApprovalsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Approvals | University Coordinator" }

async function ApprovalsContent() {
  await connection()
  return <ApprovalsView initialData={await getApprovalsAction()} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ApprovalsContent />
    </Suspense>
  )
}
