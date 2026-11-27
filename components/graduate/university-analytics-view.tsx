import { getUniversityAnalytics } from "@/lib/university/university-analytics-service"
import { AnalyticsBody } from "@/components/dashboard/analytics-body"
import { LoadNotice, PageHeader } from "./page-header"

export async function AnalyticsView() {
  const result = await getUniversityAnalytics()
  return (
    <>
      <PageHeader eyebrow="Reports" title="Analytics" description="University-wide picture of graduate accounts, tracer surveys and employment." />
      {result.ok ? <AnalyticsBody data={result.data} /> : <LoadNotice message={result.message} />}
    </>
  )
}
