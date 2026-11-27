import type { ApprovalStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const STYLES: Record<ApprovalStatus, { label: string; className: string }> = {
  PENDING: { label: "Awaiting approval", className: "bg-amber-100 text-amber-800" },
  APPROVED: { label: "Approved", className: "bg-green-100 text-green-800" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-800" },
};

/** Where a department post is in the university coordinator's approval. */
export function ApprovalBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const s = STYLES[status];
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", s.className, className)}>{s.label}</span>;
}

/** The reason a post was rejected, shown under it so the coordinator knows what to fix. */
export function ReviewNote({ status, note }: { status: ApprovalStatus; note: string | null }) {
  if (status !== "REJECTED" || !note) return null;
  return (
    <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
      <strong>Reason:</strong> {note} <span className="text-red-700/80">Edit and save to send it back for approval.</span>
    </p>
  );
}
