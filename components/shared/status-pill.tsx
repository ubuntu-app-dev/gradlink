import { cn } from "@/lib/utils"
import type { EmploymentStatus } from "@/types/landing"

const styles: Record<EmploymentStatus, string> = {
  Employed: "bg-primary text-primary-foreground",
  Seeking: "bg-primary-soft text-primary-soft-foreground",
  "Further study": "border text-body",
  Unknown: "border border-dashed border-muted-foreground/50 text-muted-foreground",
}

export function StatusPill({ status }: { status: EmploymentStatus }) {
  return <span className={cn("inline-block rounded-full px-2.5 py-px text-xs font-medium", styles[status])}>{status}</span>
}
