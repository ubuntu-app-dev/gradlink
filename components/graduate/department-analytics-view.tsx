import { connection } from "next/server"
import { getDepartmentAnalytics } from "@/lib/department/department-analytics-service"
import { AnalyticsBody } from "@/components/dashboard/analytics-body"
import { LoadNotice, PageHeader } from "./page-header"

export async function AnalyticsView() {
  await connection()
  const result = await getDepartmentAnalytics()
  return (
    <>
      <PageHeader eyebrow="Reports" title="Analytics" description="Your department's graduate accounts, tracer surveys and employment." />
      {result.ok ? <AnalyticsBody data={result.data} /> : <LoadNotice message={result.message} />}
    </>
  )
}
