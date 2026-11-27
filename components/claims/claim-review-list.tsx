"use client";

import { useState } from "react";
import { Check, ClipboardCheck, FileText, X } from "lucide-react";
import { TextAreaField } from "@/components/auth/text-area-field";
import { FormAlert } from "@/components/auth/form-alert";
import { decideClaimAction, openDiplomaAction } from "@/lib/claims/actions";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/panel";
import { Pagination, useClientPage } from "@/components/ui/pagination";
import type { PendingClaim } from "@/types/claims";

type Decision = "approved" | "rejected";

const btn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,transform] duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/** The coordinator confirms it's really the graduate, point by point, before Approve unlocks. */
const diplomaChecklist = [
  "Name matches the record",
  "Program matches the record",
  "Graduation year matches the record",
];
/** Without a document: the coordinator confirms through the registrar's contact on file or their own knowledge. */
const contactChecklist = [
  "I confirmed it's them (for example by contacting them through the record's contact details)",
  "The email they registered with belongs to them",
];
const checklistFor = (c: PendingClaim) => (c.diploma ? diplomaChecklist : contactChecklist);

export function ClaimReviewList({ initial }: { initial: PendingClaim[] }) {
  const [decided, setDecided] = useState<Record<string, Decision>>({});
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewNotice, setViewNotice] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const waiting = initial.filter((c) => !decided[c.id]).length;
  const { rows: pageRows, bind: pager } = useClientPage(initial, 5);
  const lengthOf = (id: string) => {
    const claim = initial.find((c) => c.id === id);
    return claim ? checklistFor(claim).length : 0;
  };
  const checked = (id: string) => checks[id] ?? Array.from({ length: lengthOf(id) }, () => false);
  const allChecked = (id: string) => checked(id).every(Boolean);

  function toggle(id: string, index: number) {
    const next = [...checked(id)];
    next[index] = !next[index];
    setChecks((c) => ({ ...c, [id]: next }));
  }

  async function viewDiploma(claim: PendingClaim) {
    setError(null);
    setViewNotice(null);
    const res = await openDiplomaAction({ claimId: claim.id });
    if (!res.ok) return setError(res.message);
    if (res.url)
      return void window.open(res.url, "_blank", "noopener,noreferrer");
    setViewNotice({
      id: claim.id,
      message:
        "Demo mode: no real file is stored. In production this opens the diploma through a private link that expires in about two minutes, and the view is logged.",
    });
  }

  async function decide(claim: PendingClaim, decision: "approve" | "reject") {
    setError(null);
    setBusyId(claim.id);
    const res = await decideClaimAction({
      claimId: claim.id,
      decision,
      note: decision === "reject" ? note : undefined,
    });
    setBusyId(null);
    if (!res.ok) return setError(res.message);
    setDecided((d) => ({
      ...d,
      [claim.id]: decision === "approve" ? "approved" : "rejected",
    }));
    setRejecting(null);
    setNote("");
  }

  return (
    <div>
      {waiting === 0 ? (
        <div aria-live="polite" className={initial.length ? "mb-6" : undefined}>
          <EmptyState
            icon={ClipboardCheck}
            title="All caught up"
            description="When a graduate registers for their record, their claim appears here for you to confirm."
          />
        </div>
      ) : (
        <p aria-live="polite" className="mb-6 flex items-center gap-2 text-body">
          <Badge tone="warning" dot>{waiting} waiting</Badge>
          {waiting === 1 ? "A graduate is" : "Graduates are"} waiting for you to confirm it&apos;s really them.
        </p>
      )}
      {error && (
        <div className="mb-5">
          <FormAlert>{error}</FormAlert>
        </div>
      )}

      <ul className="m-0 list-none space-y-4 p-0">
        {pageRows.map((c, i) => {
          const result = decided[c.id];
          return (
            <li
              key={c.id}
              className={cn(
                "rounded-2xl border bg-white p-6 transition-opacity duration-500 motion-safe:animate-rise",
                result && "bg-muted opacity-70",
              )}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-medium tracking-tight">
                    {c.student.fullName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {c.student.studentNumber} · {c.student.program} · Class of{" "}
                    {c.student.graduationYear}
                  </p>
                </div>
                {result ? (
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-medium",
                      result === "approved"
                        ? "bg-primary text-primary-foreground"
                        : "border text-body",
                    )}
                  >
                    {result === "approved" ? "Approved" : "Rejected"}
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {c.submittedAt}
                  </span>
                )}
              </div>

              <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">
                    Contact on the university&apos;s record
                  </dt>
                  <dd className="font-medium">
                    {c.recordContact ?? "None on file"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    Email they want to use
                  </dt>
                  <dd className="font-medium break-all">{c.requestedEmail}</dd>
                </div>
              </dl>

              {c.diploma && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary-soft p-4">
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <FileText
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">
                      {c.diploma.fileName}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {c.diploma.sizeLabel}
                    </span>
                  </span>
                  {!result && (
                    <button
                      type="button"
                      onClick={() => viewDiploma(c)}
                      className={cn(
                        btn,
                        "h-10 border border-primary/40 bg-white text-primary hover:bg-white/70",
                      )}
                    >
                      View diploma
                    </button>
                  )}
                </div>
              )}
              {viewNotice?.id === c.id && (
                <p role="status" className="mt-3 text-sm text-muted-foreground">
                  {viewNotice.message}
                </p>
              )}

              {c.evidenceNote && (
                <blockquote className="mt-4 rounded-xl bg-muted p-4 text-body">
                  <p className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Note from the graduate
                  </p>
                  {c.evidenceNote}
                </blockquote>
              )}

              {!result && (
                <div className="mt-5 space-y-5">
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium">
                      {c.diploma ? "Compare the diploma with the record" : "Before approving"}
                    </legend>
                    <div className="space-y-2">
                      {checklistFor(c).map((label, index) => (
                        <label
                          key={label}
                          className="flex items-center gap-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked(c.id)[index]}
                            onChange={() => toggle(c.id, index)}
                            className="size-5 shrink-0 accent-primary"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {rejecting === c.id ? (
                    <div className="space-y-3">
                      <TextAreaField
                        label="Reason for rejecting"
                        hint="The graduate will see this, so say what they can do next."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={500}
                      />
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => decide(c, "reject")}
                          disabled={busyId === c.id}
                          className={cn(
                            btn,
                            "bg-primary text-primary-foreground hover:bg-primary/90",
                          )}
                        >
                          Confirm rejection
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejecting(null);
                            setNote("");
                            setError(null);
                          }}
                          className={cn(
                            btn,
                            "border border-foreground/70 hover:bg-muted",
                          )}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        aria-label={`Approve ${c.student.fullName}`}
                        onClick={() => decide(c, "approve")}
                        disabled={busyId === c.id || !allChecked(c.id)}
                        className={cn(
                          btn,
                          "bg-primary text-primary-foreground hover:bg-primary/90",
                        )}
                      >
                        <Check className="size-4" aria-hidden="true" />{" "}
                        {busyId === c.id ? "Saving…" : "Approve"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Reject ${c.student.fullName}`}
                        onClick={() => {
                          setRejecting(c.id);
                          setError(null);
                        }}
                        className={cn(
                          btn,
                          "border border-foreground/70 hover:bg-muted",
                        )}
                      >
                        <X className="size-4" aria-hidden="true" /> Reject
                      </button>
                      {!allChecked(c.id) && (
                        <span className="text-sm text-muted-foreground">
                          Tick all three to approve.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {initial.length > 5 && <Pagination {...pager} noun="claims" className="mt-6" />}
    </div>
  );
}
