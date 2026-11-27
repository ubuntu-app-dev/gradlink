"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Briefcase, Check, Megaphone, X } from "lucide-react";
import { decideApprovalAction } from "@/lib/university/university-actions";
import type { ApprovalItem, ApprovalsResult } from "@/lib/university/university-approvals-service";
import { ApprovalBadge } from "@/components/shared/approval-badge";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/feedback";
import { EmptyState } from "@/components/dashboard/panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadNotice, PageHeader } from "./page-header";

function PendingCard({ item, onDone }: { item: ApprovalItem; onDone: (id: string) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const decide = (decision: "approve" | "reject") =>
    start(async () => {
      setError(null);
      const result = await decideApprovalAction({ id: item.id, kind: item.kind, decision, note: note.trim() || undefined });
      if (result.ok) {
        toast.success(decision === "approve" ? `“${item.title}” is now visible to graduates.` : "Sent back to the department with your reason.");
        onDone(item.id);
      }
      else setError(result.message);
    });

  const Icon = item.kind === "job" ? Briefcase : Megaphone;

  return (
    <article className="rounded-2xl border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{item.departmentName}</Badge>
            <span className="text-xs text-muted-foreground">{item.kind === "job" ? "Job posting" : "Announcement"}</span>
          </div>
          <h3 className="mt-2 text-lg font-medium tracking-tight">{item.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Submitted by {item.submittedBy} on {format(new Date(item.submittedAt), "MMM d, yyyy 'at' h:mm a")}
            {item.kind === "announcement" &&
              (item.publishedAt
                ? ` · publishes ${new Date(item.publishedAt) > new Date() ? format(new Date(item.publishedAt), "MMM d, yyyy 'at' h:mm a") : "as soon as approved"}`
                : " · saved as a draft")}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-muted/60 p-4 text-sm sm:ml-15">
        <p className="whitespace-pre-wrap">{item.summary}</p>
        {item.applyUrl && (
          <p className="mt-2 break-all">
            Apply link:{" "}
            <a href={item.applyUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{item.applyUrl}</a>
          </p>
        )}
      </div>

      {rejecting && (
        <div className="mt-4 space-y-2">
          <label htmlFor={`note-${item.id}`} className="text-sm font-medium">Reason for rejecting (sent to the department coordinator)</label>
          <Textarea id={`note-${item.id}`} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="e.g. The application link is broken; please check it." />
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {rejecting ? (
          <>
            <Button variant="outline" size="pill" onClick={() => { setRejecting(false); setNote(""); }} disabled={pending}>Cancel</Button>
            <Button size="pill" className="bg-danger text-white hover:bg-danger/90" onClick={() => decide("reject")} disabled={pending || !note.trim()}>
              <X className="size-4" />{pending ? "Sending…" : "Send back with reason"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="pill" onClick={() => setRejecting(true)} disabled={pending}><X className="size-4" />Reject…</Button>
            <Button size="pill" onClick={() => decide("approve")} disabled={pending}><Check className="size-4" />{pending ? "Approving…" : "Approve and publish"}</Button>
          </>
        )}
      </div>
    </article>
  );
}

export function ApprovalsView({ initialData }: { initialData: ApprovalsResult }) {
  const router = useRouter();
  const [decided, setDecided] = useState<Set<string>>(new Set());

  if (!initialData.ok) return <LoadNotice message={initialData.message} />;
  const pending = initialData.pending.filter((p) => !decided.has(`${p.kind}:${p.id}`));

  return (
    <div>
      <PageHeader
        eyebrow="Review queue"
        title="Approvals"
        description="Job postings and announcements from department coordinators. Graduates only see them once you approve them. An edited post comes back here for another review."
      />

      <section aria-labelledby="pending-heading">
        <h2 id="pending-heading" className="mb-4 text-lg font-medium">Waiting for review ({pending.length})</h2>
        {pending.length === 0 ? (
          <EmptyState icon={Check} title="All caught up" description="New jobs and announcements from department coordinators will appear here." />
        ) : (
          <div className="space-y-4">
            {pending.map((item) => (
              <PendingCard
                key={`${item.kind}:${item.id}`}
                item={item}
                onDone={() => {
                  setDecided((s) => new Set(s).add(`${item.kind}:${item.id}`));
                  router.refresh();
                }}
              />
            ))}
          </div>
        )}
      </section>

      {initialData.recent.length > 0 && (
        <section aria-labelledby="recent-heading" className="mt-12">
          <h2 id="recent-heading" className="mb-4 text-lg font-medium">Recent decisions</h2>
          <div className="overflow-x-auto rounded-2xl border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="p-3 font-medium">Post</th>
                  <th className="p-3 font-medium">Department</th>
                  <th className="p-3 font-medium">Decision</th>
                  <th className="p-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {initialData.recent.map((r) => (
                  <tr key={`${r.kind}:${r.id}`} className="border-t align-top">
                    <td className="p-3">
                      <div className="font-medium">{r.title}</div>
                      <div className="text-xs text-muted-foreground">{r.kind === "job" ? "Job posting" : "Announcement"}</div>
                    </td>
                    <td className="p-3">{r.departmentName}</td>
                    <td className="p-3">
                      <ApprovalBadge status={r.approvalStatus} />
                      {r.reviewNote && <div className="mt-1 text-xs text-muted-foreground">{r.reviewNote}</div>}
                    </td>
                    <td className="p-3 whitespace-nowrap">{r.reviewedAt ? format(new Date(r.reviewedAt), "MMM d, yyyy") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
