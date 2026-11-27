import type { Metadata } from "next"
import { Suspense } from "react"
import { AccountSettings } from "@/components/coordinator/account-settings"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Settings | University Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountSettings role="university" />
    </Suspense>
  )
}
