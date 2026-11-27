"use client";

import { useState, FormEvent } from "react";
import { Reveal } from "@/components/shared/reveal";
import { createUniversityEventAction, updateUniversityEventAction, deleteUniversityEventAction, exportEventParticipantsAction, getUniversityEventDetailAction } from "@/lib/university/university-actions";
import { LoadNotice, PageHeader } from "./page-header";
import type { UniversityEvent, UniversityEventDetail } from "@/lib/university/university-events-service";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar, Plus, Edit, Trash2, Download, ChevronDown, ChevronUp, Eye, Users } from "lucide-react";
import { format } from "date-fns";

function EventRow({ event, onView, onEdit, onDelete, onExport }: {
  event: UniversityEvent;
  onView: (id: string) => void;
  onEdit: (event: UniversityEvent) => void;
  onDelete: (id: string) => void;
  onExport: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isPast = new Date(event.startsAt) < new Date();

  return (
    <Reveal className="group">
      <div className="rounded-2xl border bg-white overflow-hidden hover:bg-muted/50 transition-colors">
        <div
          onClick={() => setExpanded(!expanded)}
          className="w-full flex flex-wrap items-center gap-x-4 gap-y-3 p-5 text-left cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium">{event.title}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(event.startsAt), "MMMM d, yyyy 'at' h:mm a")} · {event.venue}
              {isPast && <span className="mx-2 text-red-600 font-medium">Past</span>}
            </p>
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="rounded-full p-1 hover:bg-muted">
              {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            <Button variant="ghost" size="icon" onClick={() => onView(event.id)} title="View details"><Eye className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onEdit(event)} title="Edit"><Edit className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onExport(event.id)} title="Export participants"><Download className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onDelete(event.id)} className="text-destructive" title="Delete"><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
        {expanded && (
          <div className="border-t px-5 pb-5">
            <p className="whitespace-pre-wrap text-body mb-4">{event.description}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Created: {format(new Date(event.createdAt), "MMM d, yyyy")}</span>
              <span>Updated: {format(new Date(event.updatedAt), "MMM d, yyyy")}</span>
            </div>
          </div>
        )}
      </div>
    </Reveal>
  );
}

function EventForm({ event, onSubmit, onCancel }: {
  event?: UniversityEvent;
  onSubmit: (data: { title: string; description: string; venue: string; startsAt: string }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [startsAt, setStartsAt] = useState(event?.startsAt ? event.startsAt.slice(0, 16) : "");
  const [loading, setLoading] = useState(false);
  const isEditing = !!event;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !venue.trim() || !startsAt) return;
    setLoading(true);
    onSubmit({ title: title.trim(), description: description.trim(), venue: venue.trim(), startsAt });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-white p-5 space-y-4">
      <h3 className="font-semibold">{isEditing ? "Edit Event" : "Create University Event"}</h3>
      <div className="space-y-2">
        <label className="text-sm font-medium">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event title"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Description</label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Event description"
          rows={3}
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Venue</label>
        <Input
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="Event venue"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Start Date & Time</label>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || !title.trim() || !description.trim() || !venue.trim() || !startsAt}>
          {loading ? "Saving..." : isEditing ? "Update Event" : "Create Event"}
        </Button>
      </div>
    </form>
  );
}

function EventDetailModal({ event, onClose }: { event: UniversityEventDetail | null; onClose: () => void }) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-semibold">{event.title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><span className="sr-only">Close</span>✕</Button>
        </div>
        <div className="space-y-4 text-body">
          <p><strong>Description:</strong> {event.description}</p>
          <p><strong>Venue:</strong> {event.venue}</p>
          <p><strong>Starts:</strong> {format(new Date(event.startsAt), "MMMM d, yyyy 'at' h:mm a")}</p>
          <p><strong>Registrations:</strong> {event.registrations.length}</p>
        </div>
        {event.registrations.length > 0 && (
          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted">
                  <th className="p-3 text-left">Graduate</th>
                  <th className="p-3 text-left">Program</th>
                  <th className="p-3 text-left">Graduation Year</th>
                  <th className="p-3 text-left">Registered</th>
                </tr>
              </thead>
              <tbody>
                {event.registrations.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3">{r.graduateName}</td>
                    <td className="p-3">{r.program}</td>
                    <td className="p-3">{r.graduationYear}</td>
                    <td className="p-3">{format(new Date(r.registeredAt), "MMM d, yyyy")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function UniversityEventsManagementClient({ initialData }: { initialData: Awaited<ReturnType<typeof import("@/lib/university/university-actions").getUniversityEventsAction>> }) {
  const [events, setEvents] = useState<UniversityEvent[]>(initialData.ok ? initialData.data : []);
  const [editingEvent, setEditingEvent] = useState<UniversityEvent | null>(null);
  const [viewingEvent, setViewingEvent] = useState<UniversityEventDetail | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (!initialData.ok) {
    return <LoadNotice message={initialData.message} />;
  }

  const handleView = async (id: string) => {
    const detailResult = await getUniversityEventDetailAction(id);
    if (detailResult.ok) {
      setViewingEvent(detailResult.data);
    } else {
      alert(detailResult.message);
    }
  };

  const handleEdit = (event: UniversityEvent) => {
    setEditingEvent(event);
    setShowCreateForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    const result = await deleteUniversityEventAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setEvents(prev => prev.filter(e => e.id !== id));
    }
  };

  const handleExport = async (id: string) => {
    const result = await exportEventParticipantsAction(id);
    if (result.ok) {
      const blob = new Blob([result.csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `event-${id}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      alert(result.message);
    }
  };

  const handleSubmitForm = async (data: { title: string; description: string; venue: string; startsAt: string }) => {
    let result;
    if (editingEvent) {
      result = await updateUniversityEventAction(editingEvent.id, {
        title: data.title,
        description: data.description,
        venue: data.venue,
        startsAt: new Date(data.startsAt),
      });
    } else {
      result = await createUniversityEventAction(data.title, data.description, data.venue, new Date(data.startsAt));
    }
    if (result.ok) {
      setEditingEvent(null);
      setShowCreateForm(false);
      window.location.reload();
    } else {
      alert(result.message);
    }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="University Events"
        description="Create and manage university-wide alumni events."
      />
      <div className="flex justify-between items-center mb-6">
        <div>
          {showCreateForm || editingEvent ? (
            <EventForm event={editingEvent ?? undefined} onSubmit={handleSubmitForm} onCancel={() => { setEditingEvent(null); setShowCreateForm(false); }} />
          ) : (
            <Button onClick={() => setShowCreateForm(true)}><Plus className="mr-2 h-4 w-4" />Create Event</Button>
          )}
        </div>
      </div>
      {events.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No events yet. Create your first university event!
        </p>
      )}
      <div className="space-y-3">
        {events.map((e, i) => (
          <EventRow
            key={`${e.id}-${i}`}
            event={e}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onExport={handleExport}
          />
        ))}
      </div>
      <EventDetailModal event={viewingEvent} onClose={() => setViewingEvent(null)} />
    </div>
  );
}
