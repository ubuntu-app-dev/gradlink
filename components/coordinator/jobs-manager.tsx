"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNowStrict } from "date-fns";
import { Archive, Bookmark, Briefcase, Building2, ExternalLink, Eye, MapPin, Pencil, Plus, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import * as dept from "@/lib/department/department-actions";
import * as uni from "@/lib/university/university-actions";
import type { DepartmentJob, DepartmentJobDetail } from "@/lib/department/department-jobs-service";
import type { UniversityJob, UniversityJobDetail } from "@/lib/university/university-jobs-service";
import { EmptyState } from "@/components/dashboard/panel";
import { LoadNotice, PageHeader } from "@/components/graduate/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirmAction, toast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Field, Modal } from "@/components/ui/modal";
import { RowMenu, SegmentedFilter } from "@/components/ui/row-menu";
import { Pagination, useClientPage } from "@/components/ui/pagination";

type Role = "department" | "university";
type Job = (DepartmentJob | UniversityJob) & { departmentName?: string | null };
type Detail = DepartmentJobDetail | UniversityJobDetail;
type Result = { ok: true; data: Job[] } | { ok: false; message: string };
type Filter = "live" | "review" | "rejected" | "archived" | "all";

const api = {
  department: {
    create: dept.createDepartmentJobAction,
    update: dept.updateDepartmentJobAction,
    archive: dept.archiveDepartmentJobAction,
    restore: dept.restoreDepartmentJobAction,
    remove: dept.deleteDepartmentJobAction,
    detail: dept.getDepartmentJobDetailAction,
  },
  university: {
    create: uni.createUniversityJobAction,
    update: uni.updateUniversityJobAction,
    archive: uni.archiveUniversityJobAction,
    restore: uni.restoreUniversityJobAction,
    remove: uni.deleteUniversityJobAction,
    detail: uni.getUniversityJobDetailAction,
  },
} as const;

const stateOf = (j: Job): Exclude<Filter, "all"> =>
  !j.active ? "archived" : j.approvalStatus === "PENDING" ? "review" : j.approvalStatus === "REJECTED" ? "rejected" : "live";

function JobForm({ job, role, onDone }: { job: Job | null; role: Role; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState({
    title: job?.title ?? "",
    company: job?.company ?? "",
    location: job?.location ?? "",
    industry: job?.industry ?? "",
    applyUrl: job?.applyUrl ?? "",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const valid = Object.values(v).every((x) => x.trim());
  const resubmits = role === "department" && job?.approvalStatus === "APPROVED";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    start(async () => {
      const data = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])) as typeof v;
      const result = job ? await api[role].update(job.id, data) : await api[role].create(data);
      if (!result.ok) return toast.error(result.message);
      toast.success(
        role === "department"
          ? job
            ? "Saved and sent to the university coordinator for review."
            : "Job submitted. It goes live once the university coordinator approves it."
          : job
            ? "Job updated."
            : "Job posted. Graduates can see it now.",
      );
      onDone();
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {resubmits && (
        <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Saving changes sends this job back for approval. Graduates won&apos;t see it until it&apos;s approved again.
        </p>
      )}
      <Field label="Job title" htmlFor="job-title">
        <Input id="job-title" value={v.title} onChange={set("title")} placeholder="e.g. Junior web developer" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" htmlFor="job-company">
          <Input id="job-company" value={v.company} onChange={set("company")} required />
        </Field>
        <Field label="Industry" htmlFor="job-industry">
          <Input id="job-industry" value={v.industry} onChange={set("industry")} placeholder="e.g. IT, Healthcare" required />
        </Field>
      </div>
      <Field label="Location" htmlFor="job-location">
        <Input id="job-location" value={v.location} onChange={set("location")} placeholder="e.g. Dagupan City or Remote" required />
      </Field>
      <Field label="Application link" htmlFor="job-url" hint="Where graduates apply. Must start with https://">
        <Input id="job-url" type="url" value={v.applyUrl} onChange={set("applyUrl")} placeholder="https://" required />
      </Field>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="pill" onClick={onDone} disabled={pending}>Cancel</Button>
        <Button type="submit" size="pill" disabled={pending || !valid}>
          {pending ? "Saving…" : job ? (resubmits ? "Save and resubmit" : "Save changes") : role === "department" ? "Submit for approval" : "Post job"}
        </Button>
      </div>
    </form>
  );
}

function StateBadge({ job }: { job: Job }) {
  switch (stateOf(job)) {
    case "archived":
      return <Badge>Archived</Badge>;
    case "review":
      return <Badge tone="warning" dot>In review</Badge>;
    case "rejected":
      return <Badge tone="danger">Needs changes</Badge>;
    default:
      return <Badge tone="success">Live</Badge>;
  }
}

/** Job postings for either coordinator portal. */
export function JobsManager({ role, initialData }: { role: Role; initialData: Result }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Job | null | "new">(null);
  const [viewing, setViewing] = useState<Detail | null>(null);
  const jobs = useMemo(() => (initialData.ok ? initialData.data : []), [initialData]);
  const counts = useMemo(() => {
    const c = { live: 0, review: 0, rejected: 0, archived: 0, all: jobs.length };
    jobs.forEach((j) => c[stateOf(j)]++);
    return c;
  }, [jobs]);
  const [filter, setFilter] = useState<Filter>(role === "department" && counts.rejected ? "rejected" : "all");
  const filteredJobs = filter === "all" ? jobs : jobs.filter((j) => stateOf(j) === filter);
  const { rows: shown, bind: pager } = useClientPage(filteredJobs, 10, filter);

  async function view(id: string) {
    const result = await api[role].detail(id);
    if (result.ok) setViewing(result.data);
    else toast.error(result.message);
  }

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    const result = await fn();
    if (!result.ok) return toast.error(result.message ?? "Something went wrong.");
    toast.success(success);
    router.refresh();
  }

  async function remove(j: Job) {
    const ok = await confirmAction({
      title: `Delete “${j.title}”?`,
      description: j.savedCount
        ? `${j.savedCount} ${j.savedCount === 1 ? "graduate has" : "graduates have"} saved it. To keep their history, archive it instead.`
        : "This can't be undone. Archive it instead if you might need it again.",
      confirmLabel: "Delete job",
      tone: "danger",
    });
    if (ok) await run(() => api[role].remove(j.id), "Job deleted.");
  }

  const create = (
    <Button size="pill" onClick={() => setEditing("new")}>
      <Plus className="size-4" aria-hidden="true" />
      {role === "department" ? "Submit a job" : "Post a job"}
    </Button>
  );

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: counts.all },
    { value: "live", label: "Live", count: counts.live },
    { value: "review", label: "In review", count: counts.review },
    ...(counts.rejected ? [{ value: "rejected" as const, label: "Needs changes", count: counts.rejected }] : []),
    { value: "archived", label: "Archived", count: counts.archived },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Careers"
        title="Job opportunities"
        description={
          role === "department"
            ? "Openings for your department's graduates. New and edited posts are reviewed by the university coordinator before graduates see them."
            : "University-wide openings, plus those departments have posted. Department posts go live once you approve them on Approvals."
        }
      >
        {initialData.ok && create}
      </PageHeader>

      {!initialData.ok ? (
        <LoadNotice message={initialData.message} />
      ) : jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="No job postings yet" description="Share an opening with your graduates." action={create} />
      ) : (
        <div className="space-y-4">
          <SegmentedFilter label="Show jobs" value={filter} onChange={setFilter} options={filters} />
          {filteredJobs.length === 0 ? (
            <EmptyState compact icon={Briefcase} title="Nothing here" description="No jobs match this filter." />
          ) : (
            <ul className="space-y-3">
              {shown.map((j) => (
                <li key={j.id} className="rounded-2xl border bg-white p-4 transition-colors hover:border-primary/25 sm:p-5">
                  <div className="flex items-start gap-4">
                    <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary sm:grid">
                      <Briefcase className="size-5" aria-hidden="true" />
                    </span>
                    <button type="button" onClick={() => view(j.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{j.title}</p>
                        <StateBadge job={j} />
                        {role === "university" && (
                          <Badge tone={j.departmentName ? "brand" : "info"}>{j.departmentName ?? "University-wide"}</Badge>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Building2 className="size-3.5" aria-hidden="true" />{j.company}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" />{j.location}</span>
                        <span>{j.industry}</span>
                        <span>{formatDistanceToNowStrict(new Date(j.createdAt), { addSuffix: true })}</span>
                      </p>
                    </button>
                    <span className="hidden items-center gap-1.5 pt-2.5 text-sm text-muted-foreground sm:inline-flex" title="Graduates who saved this job">
                      <Bookmark className="size-4" aria-hidden="true" />
                      <span className="tabular-nums">{j.savedCount}</span>
                    </span>
                    <RowMenu
                      label={`Actions for ${j.title}`}
                      actions={[
                        { label: "View details", icon: Eye, onSelect: () => view(j.id) },
                        { label: "Open application link", icon: ExternalLink, onSelect: () => window.open(j.applyUrl, "_blank", "noopener,noreferrer") },
                        { label: "Review in Approvals", icon: ShieldCheck, onSelect: () => router.push("/university/approvals"), hidden: role !== "university" || stateOf(j) !== "review" },
                        { label: "Edit", icon: Pencil, onSelect: () => setEditing(j) },
                        { label: "Archive", icon: Archive, onSelect: () => run(() => api[role].archive(j.id), "Job archived. Graduates no longer see it."), hidden: !j.active },
                        { label: "Restore", icon: RotateCcw, onSelect: () => run(() => api[role].restore(j.id), "Job restored."), hidden: j.active },
                        { label: "Delete", icon: Trash2, onSelect: () => remove(j), danger: true },
                      ]}
                    />
                  </div>
                  {j.approvalStatus === "REJECTED" && j.reviewNote && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger sm:ml-15">
                      <p><span className="font-medium">University coordinator:</span> {j.reviewNote}</p>
                      {role === "department" && (
                        <Button size="sm" variant="outline" className="rounded-full bg-white" onClick={() => setEditing(j)}>
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit and resubmit
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pagination {...pager} noun="jobs" />
        </div>
      )}

      <Modal
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? (role === "department" ? "Submit a job opportunity" : "Post a job opportunity") : "Edit job"}
        description={role === "department" ? "Reviewed by the university coordinator before graduates see it." : "Visible to all graduates as soon as you post it."}
      >
        {editing !== null && <JobForm role={role} job={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>

      <Modal
        open={viewing !== null}
        onOpenChange={(o) => !o && setViewing(null)}
        size="lg"
        title={viewing?.title ?? ""}
        description={viewing ? `${viewing.company} · ${viewing.location} · ${viewing.industry}` : undefined}
      >
        {viewing && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StateBadge job={viewing} />
              <a href={viewing.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium break-all text-primary hover:underline">
                {viewing.applyUrl}
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium">
                Graduates who saved it <span className="text-muted-foreground tabular-nums">({viewing.interestedGraduates.length})</span>
              </h3>
              {viewing.interestedGraduates.length === 0 ? (
                <EmptyState compact icon={Bookmark} title="No one has saved it yet" />
              ) : (
                <div className="overflow-hidden rounded-xl border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted text-left text-xs tracking-wide text-muted-foreground uppercase">
                      <tr>
                        <th className="px-3 py-2 font-medium">Graduate</th>
                        <th className="px-3 py-2 font-medium">Contact</th>
                        <th className="px-3 py-2 text-right font-medium">Saved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {viewing.interestedGraduates.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2.5">
                            <div className="font-medium">{r.graduateName}</div>
                            <div className="text-xs text-muted-foreground">{r.program} · {r.graduationYear}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            {r.email && <div className="break-all">{r.email}</div>}
                            {r.contactNumber && <div className="text-xs text-muted-foreground">{r.contactNumber}</div>}
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground">
                            {formatDistanceToNowStrict(new Date(r.savedAt), { addSuffix: true })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
