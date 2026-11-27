"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Archive, Megaphone, Pencil, Plus, RotateCcw, Send, ShieldCheck } from "lucide-react";
import * as dept from "@/lib/department/department-actions";
import * as uni from "@/lib/university/university-actions";
import type { DepartmentAnnouncement } from "@/lib/department/department-announcements-service";
import type { UniversityAnnouncement } from "@/lib/university/university-announcements-service";
import { EmptyState } from "@/components/dashboard/panel";
import { LoadNotice, PageHeader } from "@/components/graduate/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Field, Modal } from "@/components/ui/modal";
import { RowMenu, SegmentedFilter } from "@/components/ui/row-menu";
import { Pagination, useClientPage } from "@/components/ui/pagination";
import { Textarea } from "@/components/ui/textarea";
import { toDateTimeLocal } from "@/lib/format/relative-time";
import { cn } from "@/lib/utils";

type Role = "department" | "university";
type Item = (DepartmentAnnouncement | UniversityAnnouncement) & Partial<Pick<DepartmentAnnouncement, "approvalStatus" | "reviewNote">>;
type Result = { ok: true; data: Item[] } | { ok: false; message: string };
type When = "now" | "later" | "draft";

const api = {
  department: {
    create: dept.createDepartmentAnnouncementAction,
    update: dept.updateDepartmentAnnouncementAction,
    archive: dept.archiveDepartmentAnnouncementAction,
    restore: dept.restoreDepartmentAnnouncementAction,
  },
  university: {
    create: uni.createUniversityAnnouncementAction,
    update: uni.updateUniversityAnnouncementAction,
    archive: uni.archiveUniversityAnnouncementAction,
    restore: uni.restoreUniversityAnnouncementAction,
  },
} as const;

/** Can this coordinator change it? Departments see university announcements read-only. */
const mine = (a: Item, role: Role) => role === "university" || a.scope === "DEPARTMENT";

function AnnouncementForm({ item, role, onDone }: { item: Item | null; role: Role; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(item?.title ?? "");
  const [body, setBody] = useState(item?.body ?? "");
  const initialWhen: When = !item ? "now" : !item.publishedAt ? "draft" : new Date(item.publishedAt) > new Date() ? "later" : "now";
  const [when, setWhen] = useState<When>(initialWhen);
  const [at, setAt] = useState(toDateTimeLocal(item?.publishedAt));
  const valid = title.trim() && body.trim() && (when !== "later" || at);
  const resubmits =
    role === "department" && item?.approvalStatus === "APPROVED" && (title.trim() !== item.title || body.trim() !== item.body);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    start(async () => {
      // "Now" keeps an already-published time, so editing a typo doesn't bump it to the top.
      const publishedAt =
        when === "draft" ? null : when === "later" ? new Date(at).toISOString() : initialWhen === "now" && item?.publishedAt ? item.publishedAt : new Date().toISOString();
      const data = { title: title.trim(), body: body.trim(), publishedAt };
      const result = item ? await api[role].update(item.id, data) : await api[role].create(data);
      if (!result.ok) return toast.error(result.message);
      toast.success(
        role === "department" && (!item || resubmits)
          ? "Sent to the university coordinator for approval."
          : when === "draft"
            ? "Saved as a draft."
            : item
              ? "Announcement updated."
              : "Announcement published.",
      );
      onDone();
      router.refresh();
    });
  }

  const choice = (value: When, label: string, hint: string) => (
    <label
      className={cn(
        "flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors",
        when === value ? "border-primary bg-primary-soft/50" : "hover:bg-muted/60",
      )}
    >
      <input type="radio" name="when" className="mt-1 size-4 accent-primary" checked={when === value} onChange={() => setWhen(value)} />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      {resubmits && (
        <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Changing the title or text sends this announcement back for approval.
        </p>
      )}
      <Field label="Title" htmlFor="an-title">
        <Input id="an-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </Field>
      <Field label="Message" htmlFor="an-body">
        <Textarea id="an-body" value={body} onChange={(e) => setBody(e.target.value)} rows={6} required />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">When should graduates see it?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {choice("now", role === "department" ? "When approved" : "Now", role === "department" ? "As soon as it's approved" : "Publish immediately")}
          {choice("later", "Schedule", "Pick a date and time")}
          {choice("draft", "Draft", "Not published yet")}
        </div>
        {when === "later" && (
          <Input type="datetime-local" aria-label="Publish at" className="mt-3" value={at} onChange={(e) => setAt(e.target.value)} required />
        )}
      </fieldset>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="pill" onClick={onDone} disabled={pending}>Cancel</Button>
        <Button type="submit" size="pill" disabled={pending || !valid}>
          {pending ? "Saving…" : role === "department" && (!item || resubmits) ? "Submit for approval" : item ? "Save changes" : when === "draft" ? "Save draft" : "Publish"}
        </Button>
      </div>
    </form>
  );
}

function Status({ a, role }: { a: Item; role: Role }) {
  if (a.status === "archived") return <Badge>Archived</Badge>;
  if (role === "department" && a.scope === "DEPARTMENT") {
    if (a.approvalStatus === "PENDING") return <Badge tone="warning" dot>In review</Badge>;
    if (a.approvalStatus === "REJECTED") return <Badge tone="danger">Needs changes</Badge>;
  }
  if (a.status === "draft") return <Badge>Draft</Badge>;
  if (a.status === "scheduled") return <Badge tone="info">Scheduled</Badge>;
  return <Badge tone="success">Published</Badge>;
}

/** Announcements for either coordinator portal. */
export function AnnouncementsManager({ role, initialData }: { role: Role; initialData: Result }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Item | null | "new">(null);
  const [filter, setFilter] = useState<"active" | "archived" | "university">("active");
  const items = useMemo(() => (initialData.ok ? initialData.data : []), [initialData]);

  const own = items.filter((a) => mine(a, role));
  const universityOnes = items.filter((a) => !mine(a, role));
  const active = own.filter((a) => a.status !== "archived");
  const archived = own.filter((a) => a.status === "archived");
  const filteredItems = filter === "active" ? active : filter === "archived" ? archived : universityOnes;
  const { rows: shown, bind: pager } = useClientPage(filteredItems, 10, filter);

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    const result = await fn();
    if (!result.ok) return toast.error(result.message ?? "Something went wrong.");
    toast.success(success);
    router.refresh();
  }

  const create = (
    <Button size="pill" onClick={() => setEditing("new")}>
      <Plus className="size-4" aria-hidden="true" />
      New announcement
    </Button>
  );

  return (
    <>
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        description={
          role === "department"
            ? "News for your department's graduates. New announcements, and edits to their text, are approved by the university coordinator first."
            : "News for every graduate. Department announcements are reviewed on Approvals."
        }
      >
        {initialData.ok && create}
      </PageHeader>

      {!initialData.ok ? (
        <LoadNotice message={initialData.message} />
      ) : (
        <div className="space-y-4">
          <SegmentedFilter
            label="Show announcements"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "active", label: role === "department" ? "Your department" : "Current", count: active.length },
              { value: "archived", label: "Archived", count: archived.length },
              ...(role === "department" ? [{ value: "university" as const, label: "From the university", count: universityOnes.length }] : []),
            ]}
          />
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={filter === "archived" ? "Nothing archived" : "No announcements yet"}
              description={filter === "active" ? "Tell your graduates about events, deadlines and opportunities." : undefined}
              action={filter === "active" ? create : undefined}
            />
          ) : (
            <ul className="space-y-3">
              {shown.map((a) => {
                const editable = mine(a, role);
                return (
                  <li key={a.id} className="rounded-2xl border bg-white p-4 sm:p-5">
                    <div className="flex items-start gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Status a={a} role={role} />
                          <span className="text-xs text-muted-foreground">
                            {a.publishedAt
                              ? `${a.status === "scheduled" ? "Publishes" : "Published"} ${format(new Date(a.publishedAt), "MMM d, yyyy 'at' h:mm a")}`
                              : `Created ${format(new Date(a.createdAt), "MMM d, yyyy")}`}
                          </span>
                        </div>
                        <p className="mt-2 font-medium">{a.title}</p>
                        <p className="mt-1 line-clamp-3 text-sm whitespace-pre-wrap text-body">{a.body}</p>
                      </div>
                      {editable && (
                        <RowMenu
                          label={`Actions for ${a.title}`}
                          actions={[
                            { label: "Edit", icon: Pencil, onSelect: () => setEditing(a), hidden: a.status === "archived" },
                            {
                              label: "Publish now",
                              icon: Send,
                              onSelect: () => run(() => api[role].update(a.id, { publishedAt: new Date().toISOString() }), "Published."),
                              hidden: a.status !== "draft" && a.status !== "scheduled",
                            },
                            { label: "Archive", icon: Archive, onSelect: () => run(() => api[role].archive(a.id), "Archived. Graduates no longer see it."), hidden: a.status === "archived" },
                            { label: "Restore", icon: RotateCcw, onSelect: () => run(() => api[role].restore(a.id), "Restored."), hidden: a.status !== "archived" },
                          ]}
                        />
                      )}
                    </div>
                    {a.approvalStatus === "REJECTED" && a.reviewNote && role === "department" && a.status !== "archived" && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
                        <p><span className="font-medium">University coordinator:</span> {a.reviewNote}</p>
                        <Button size="sm" variant="outline" className="rounded-full bg-white" onClick={() => setEditing(a)}>
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit and resubmit
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination {...pager} noun="announcements" />
        </div>
      )}

      <Modal
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "New announcement" : "Edit announcement"}
        description={role === "department" ? "Your department's graduates see it once it's approved." : "Every graduate sees it."}
      >
        {editing !== null && <AnnouncementForm role={role} item={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
