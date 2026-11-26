import Link from "next/link";
import { BadgeCheck, Briefcase } from "lucide-react";
import { connection } from "next/server";
import { Reveal } from "@/components/shared/reveal";
import { formatAgo } from "@/lib/format/relative-time";
import { monthLabel } from "@/lib/graduate/employment-mapping";
import { readEmployment } from "@/lib/graduate/graduate-service";
import { cn } from "@/lib/utils";
import type { EmploymentRecordView } from "@/types/graduate";
import { EmploymentForm } from "./employment-form";
import { LoadNotice, PageHeader } from "./page-header";

const detail = (k: string, v?: string) =>
  v ? (
    <div key={k}>
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  ) : null;

function RecordCard({
  r,
  now,
  delay = 0,
}: {
  r: EmploymentRecordView;
  now: number;
  delay?: number;
}) {
  const unemployed = r.status.startsWith("Unemployed");
  const period = r.dateHired
    ? `${monthLabel(r.dateHired)} to ${r.current ? "present" : monthLabel(r.endedAt) || "later"}`
    : r.current
      ? "Current"
      : r.endedAt
        ? `Until ${monthLabel(r.endedAt)}`
        : "";
  return (
    <Reveal
      delay={delay}
      className={cn(
        "rounded-2xl border bg-white p-6",
        r.current && "border-primary/40",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <Briefcase className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-medium tracking-tight">
              {unemployed
                ? r.status
                : [r.position, r.employer].filter(Boolean).join(" at ") ||
                  r.status}
            </h3>
            <p className="text-sm text-muted-foreground">
              {[unemployed ? "" : r.status, period].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        {r.current && (
          <span className="rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">
            Current
          </span>
        )}
      </div>
      {!unemployed && (
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {detail("Position level", r.positionLevel)}
          {detail("Employment type", r.employmentType)}
          {detail("Sector", r.sector)}
          {detail("Nature of business", r.nature)}
          {detail("How you rate it", r.alignment)}
        </dl>
      )}
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <BadgeCheck
            className={cn(
              "size-4",
              r.verification === "verified"
                ? "text-primary"
                : "text-muted-foreground/60",
            )}
            aria-hidden="true"
          />
          {r.verification === "verified"
            ? "Verified by your department"
            : "Self-reported"}
        </span>
        <span>Updated {formatAgo(r.updatedAt, now)}</span>
      </p>
    </Reveal>
  );
}

export async function EmploymentView() {
  await connection();
  const result = await readEmployment();
  if (!result.ok) return <LoadNotice message={result.message} />;
  const current = result.data.find((r) => r.current);
  const now = new Date().getTime();
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Employment information"
        description="Keep this current. Your department uses it to report where graduates are. Saving a new answer moves the old one to your history."
      />
      {current && (
        <section aria-labelledby="current-heading" className="mb-10">
          <h2
            id="current-heading"
            className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase"
          >
            What we have now
          </h2>
          <RecordCard r={current} now={now} />
        </section>
      )}
      <section
        aria-labelledby="update-heading"
        className="rounded-2xl border bg-white p-6 sm:p-8"
      >
        <h2
          id="update-heading"
          className="mb-6 text-xl font-medium tracking-tight"
        >
          {current ? "Update your employment" : "Tell us where you are now"}
        </h2>
        <EmploymentForm />
      </section>
    </div>
  );
}

export async function EmploymentHistoryView() {
  await connection();
  const result = await readEmployment();
  if (!result.ok) return <LoadNotice message={result.message} />;
  const now = new Date().getTime();
  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Employment history"
        description="Every status and job you have told us about, newest first."
      >
        <Link
          href="/graduate/employment"
          className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Update employment
        </Link>
      </PageHeader>
      <div className="space-y-4">
        {result.data.map((r, i) => (
          <RecordCard key={r.id} r={r} now={now} delay={i * 100} />
        ))}
      </div>
    </div>
  );
}
