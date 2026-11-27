import type { ApprovalStatus } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";

const LABEL = {
  PENDING: { label: "In review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
} as const;

/** Where a department post is in the university coordinator's approval. */
export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const s = LABEL[status];
  return <Badge tone={s.tone} dot={status === "PENDING"}>{s.label}</Badge>;
}
