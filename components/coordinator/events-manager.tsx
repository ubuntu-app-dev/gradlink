"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { format, isPast } from "date-fns";
import { CalendarDays, CalendarPlus, Download, Eye, MapPin, Pencil, Trash2, Users } from "lucide-react";
import * as dept from "@/lib/department/department-actions";
import * as uni from "@/lib/university/university-actions";
import type { DepartmentEvent, DepartmentEventDetail } from "@/lib/department/department-events-service";
import type { UniversityEvent, UniversityEventDetail } from "@/lib/university/university-events-service";
import { EmptyState } from "@/components/dashboard/panel";
import { PageHeader, LoadNotice } from "@/components/graduate/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirmAction, toast } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Field, Modal } from "@/components/ui/modal";
import { RowMenu, SegmentedFilter } from "@/components/ui/row-menu";
import { Pagination, useClientPage } from "@/components/ui/pagination";
import { Textarea } from "@/components/ui/textarea";
import { toDateTimeLocal } from "@/lib/format/relative-time";

type Role = "department" | "university";
type Event = (DepartmentEvent | UniversityEvent) & { canEdit?: boolean; departmentName?: string | null };
type Detail = DepartmentEventDetail | UniversityEventDetail;
type Result = { ok: true; data: Event[] } | { ok: false; message: string };

const api = {
  department: {
    create: dept.createDepartmentEventAction,
    update: dept.updateDepartmentEventAction,
    remove: dept.deleteDepartmentEventAction,
    detail: dept.getDepartmentEventDetailAction,
    exportCsv: dept.exportEventParticipantsAction,
  },
  university: {
    create: uni.createUniversityEventAction,
    update: uni.updateUniversityEventAction,
    remove: uni.deleteUniversityEventAction,
    detail: uni.getUniversityEventDetailAction,
    exportCsv: uni.exportEventParticipantsAction,
  },
} as const;

const COPY = {
  department: {
    description: "Alumni events for your department's graduates. University-wide events are shown for reference.",
    empty: "Create your department's first alumni event.",
  },
  university: {
    description: "University-wide alumni events, plus the ones departments have created.",
    empty: "Create the first alumni event for all graduates.",
  },
};

function EventForm({ event, onDone, role }: { event: Event | null; onDone: () => void; role: Role }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState({
    title: event?.title ?? "",
    description: event?.description ?? "",
    venue: event?.venue ?? "",
    startsAt: toDateTimeLocal(event?.startsAt),
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  const valid = v.title.trim() && v.description.trim() && v.venue.trim() && v.startsAt;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    start(async () => {
      const data = { title: v.title.trim(), description: v.description.trim(), venue: v.venue.trim(), startsAt: new Date(v.startsAt) };
      const result = event
        ? await api[role].update(event.id, data)
        : await api[role].create(data.title, data.description, data.venue, data.startsAt);
      if (!result.ok) return toast.error(result.message);
      toast.success(event ? "Event updated." : "Event created.");
      onDone();
      router.refresh();
    });
  }

  return (
    <form id="event-form" onSubmit={submit} className="space-y-4">
      <Field label="Title" htmlFor="ev-title">
        <Input id="ev-title" value={v.title} onChange={set("title")} placeholder="e.g. Alumni Homecoming 2026" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date and time" htmlFor="ev-when">
          <Input id="ev-when" type="datetime-local" value={v.startsAt} onChange={set("startsAt")} required />
        </Field>
        <Field label="Venue" htmlFor="ev-venue">
          <Input id="ev-venue" value={v.venue} onChange={set("venue")} placeholder="e.g. University gymnasium" required />
        </Field>
      </div>
      <Field label="Description" htmlFor="ev-desc" hint="What graduates should know: program, who can bring guests, what to bring.">
        <Textarea id="ev-desc" value={v.description} onChange={set("description")} rows={5} required />
      </Field>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="pill" onClick={onDone} disabled={pending}>Cancel</Button>
        <Button type="submit" size="pill" disabled={pending || !valid}>{pending ? "Saving…" : event ? "Save changes" : "Create event"}</Button>
      </div>
    </form>
  );
}

function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <div className="grid w-14 shrink-0 place-items-center rounded-2xl bg-primary-soft py-2 text-primary-soft-foreground">
      <span className="text-[11px] font-semibold tracking-wider uppercase">{format(d, "MMM")}</span>
      <span className="text-xl leading-tight font-medium tabular-nums">{format(d, "d")}</span>
    </div>
  );
}

/** Alumni events for either coordinator portal. */
export function EventsManager({ role, initialData }: { role: Role; initialData: Result }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Event | null | "new">(null);
  const [viewing, setViewing] = useState<Detail | null>(null);
  const [filter, setFilter] = useState<"upcoming" | "past" | "all">("upcoming");

  const events = useMemo(() => (initialData.ok ? initialData.data : []), [initialData]);
  const upcoming = events.filter((e) => !isPast(new Date(e.startsAt)));
  const past = events.filter((e) => isPast(new Date(e.startsAt)));
  const filteredEvents = filter === "upcoming" ? upcoming : filter === "past" ? [...past].reverse() : events;
  const { rows: shown, bind: pager } = useClientPage(filteredEvents, 10, filter);

  async function view(id: string) {
    const result = await api[role].detail(id);
    if (result.ok) setViewing(result.data);
    else toast.error(result.message);
  }

  async function exportCsv(e: Event) {
    const result = await api[role].exportCsv(e.id);
    if (!result.ok) return toast.error(result.message);
    const url = URL.createObjectURL(new Blob([result.csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `${e.title.replace(/[^\w]+/g, "-").toLowerCase()}-participants.csv`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function remove(e: Event) {
    const ok = await confirmAction({
      title: `Delete “${e.title}”?`,
      description: e.registrationCount
        ? `${e.registrationCount} ${e.registrationCount === 1 ? "graduate has" : "graduates have"} registered. Their registrations are deleted too. This can't be undone.`
        : "This can't be undone.",
      confirmLabel: "Delete event",
      tone: "danger",
    });
    if (!ok) return;
    const result = await api[role].remove(e.id);
    if (!result.ok) return toast.error(result.message);
    toast.success("Event deleted.");
    router.refresh();
  }

  const create = (
    <Button size="pill" onClick={() => setEditing("new")}>
      <CalendarPlus className="size-4" aria-hidden="true" />
      New event
    </Button>
  );

  return (
    <>
      <PageHeader eyebrow="Engagement" title="Alumni events" description={COPY[role].description}>
        {initialData.ok && create}
      </PageHeader>

      {!initialData.ok ? (
        <LoadNotice message={initialData.message} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events yet" description={COPY[role].empty} action={create} />
      ) : (
        <div className="space-y-4">
          <SegmentedFilter
            label="Show events"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "upcoming", label: "Upcoming", count: upcoming.length },
              { value: "past", label: "Past", count: past.length },
              { value: "all", label: "All", count: events.length },
            ]}
          />
          {filteredEvents.length === 0 ? (
            <EmptyState compact icon={CalendarDays} title={filter === "upcoming" ? "No upcoming events" : "No past events"} />
          ) : (
            <ul className="space-y-3">
              {shown.map((e) => {
                const editable = e.canEdit !== false;
                const pastEvent = isPast(new Date(e.startsAt));
                return (
                  <li key={e.id} className="flex items-center gap-4 rounded-2xl border bg-white p-4 transition-colors hover:border-primary/25 sm:p-5">
                    <DateTile iso={e.startsAt} />
                    <button type="button" onClick={() => view(e.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{e.title}</p>
                        {role === "department" && !editable && <Badge tone="info">University</Badge>}
                        {role === "university" && e.departmentName && <Badge tone="brand">{e.departmentName}</Badge>}
                        {pastEvent && <Badge>Past</Badge>}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <span>{format(new Date(e.startsAt), "EEE, h:mm a")}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" />{e.venue}</span>
                      </p>
                    </button>
                    <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:inline-flex" title="Registered graduates">
                      <Users className="size-4" aria-hidden="true" />
                      <span className="tabular-nums">{e.registrationCount}</span>
                    </span>
                    <RowMenu
                      label={`Actions for ${e.title}`}
                      actions={[
                        { label: "View registrations", icon: Eye, onSelect: () => view(e.id) },
                        { label: "Download registrations", icon: Download, onSelect: () => exportCsv(e) },
                        { label: "Edit", icon: Pencil, onSelect: () => setEditing(e), hidden: !editable },
                        { label: "Delete", icon: Trash2, onSelect: () => remove(e), danger: true, hidden: !editable },
                      ]}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination {...pager} noun="events" />
        </div>
      )}

      <Modal
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "New alumni event" : "Edit event"}
        description={role === "department" ? "Visible to your department's graduates." : "Visible to all graduates."}
      >
        {editing !== null && <EventForm role={role} event={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>

      <Modal
        open={viewing !== null}
        onOpenChange={(o) => !o && setViewing(null)}
        size="lg"
        title={viewing?.title ?? ""}
        description={viewing ? `${format(new Date(viewing.startsAt), "EEEE, MMMM d, yyyy 'at' h:mm a")} · ${viewing.venue}` : undefined}
      >
        {viewing && (
          <div className="space-y-5">
            <p className="text-sm whitespace-pre-wrap text-body">{viewing.description}</p>
            <div>
              <h3 className="mb-3 text-sm font-medium">
                Registrations <span className="text-muted-foreground tabular-nums">({viewing.registrations.length})</span>
              </h3>
              {viewing.registrations.length === 0 ? (
                <EmptyState compact icon={Users} title="No registrations yet" />
              ) : (
                <div className="overflow-hidden rounded-xl border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted text-left text-xs tracking-wide text-muted-foreground uppercase">
                      <tr>
                        <th className="px-3 py-2 font-medium">Graduate</th>
                        <th className="px-3 py-2 font-medium">Program</th>
                        <th className="px-3 py-2 text-right font-medium">Registered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {viewing.registrations.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2.5">
                            <div className="font-medium">{r.graduateName}</div>
                            <div className="text-xs text-muted-foreground">{r.studentNumber}</div>
                          </td>
                          <td className="px-3 py-2.5">{r.program} · {r.graduationYear}</td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground">{format(new Date(r.registeredAt), "MMM d")}</td>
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
