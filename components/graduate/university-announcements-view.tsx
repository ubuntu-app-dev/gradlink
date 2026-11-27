"use client";

import { useState, FormEvent } from "react";
import { Reveal } from "@/components/shared/reveal";
import { createUniversityAnnouncementAction, archiveUniversityAnnouncementAction, updateUniversityAnnouncementAction, restoreUniversityAnnouncementAction } from "@/lib/university/university-actions";
import { LoadNotice, PageHeader } from "./page-header";
import type { UniversityAnnouncement, AnnouncementStatus, AnnouncementsManagementResult } from "@/lib/university/university-announcements-service";
import { cn } from "@/lib/utils";
import { toDateTimeLocal } from "@/lib/format/relative-time";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ChevronDown, ChevronUp, Trash2, Edit, Archive, RotateCcw, Clock, Calendar, Send, FileText } from "lucide-react";
import { format } from "date-fns";

function getStatusBadge(status: AnnouncementStatus) {
  const styles: Record<AnnouncementStatus, string> = {
    draft: "bg-yellow-100 text-yellow-800",
    scheduled: "bg-blue-100 text-blue-800",
    published: "bg-green-100 text-green-800",
    archived: "bg-gray-100 text-gray-800",
  };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>;
}

function AnnouncementRow({ announcement, onDelete, onEdit, onArchive, onRestore, onPublishNow }: {
  announcement: UniversityAnnouncement;
  onDelete: (id: string) => void;
  onEdit: (announcement: UniversityAnnouncement) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onPublishNow: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Reveal className="group">
      <div className="rounded-2xl border bg-white overflow-hidden hover:bg-muted/50 transition-colors">
        <div
          onClick={() => setExpanded(!expanded)}
          className="w-full flex flex-wrap items-center gap-x-4 gap-y-3 p-5 text-left cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-medium">{announcement.title}</p>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                "bg-blue-100 text-blue-800"
              )}>
                University
              </span>
              {getStatusBadge(announcement.status)}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {announcement.publishedAt ? format(new Date(announcement.publishedAt), "MMMM d, yyyy 'at' h:mm a") : "Not published"}
              {announcement.status === "scheduled" && <span className="mx-2">·</span>}
              {announcement.status === "scheduled" && <Clock className="inline h-3.5 w-3.5" />}
              {announcement.status === "scheduled" && <span className="text-blue-600 font-medium">Scheduled</span>}
              {announcement.status === "archived" && <span className="mx-2">·</span>}
              {announcement.status === "archived" && <Archive className="inline h-3.5 w-3.5" />}
              {announcement.status === "archived" && <span className="text-gray-600 font-medium">Archived</span>}
            </p>
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="rounded-full p-1 hover:bg-muted">
              {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            <>
              <Button variant="ghost" size="icon" onClick={() => onEdit(announcement)} title="Edit"><Edit className="h-4 w-4" /></Button>
              {announcement.status === "draft" && (
                <Button variant="ghost" size="icon" onClick={() => onPublishNow(announcement.id)} title="Publish now"><Send className="h-4 w-4" /></Button>
              )}
              {announcement.status === "published" && (
                <Button variant="ghost" size="icon" onClick={() => onArchive(announcement.id)} title="Archive" className="text-orange-600"><Archive className="h-4 w-4" /></Button>
              )}
              {announcement.status === "archived" && (
                <Button variant="ghost" size="icon" onClick={() => onRestore(announcement.id)} title="Restore" className="text-green-600"><RotateCcw className="h-4 w-4" /></Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => onDelete(announcement.id)} className="text-destructive" title="Delete"><Trash2 className="h-4 w-4" /></Button>
            </>
          </div>
        </div>
        {expanded && (
          <div className="border-t px-5 pb-5">
            <p className="whitespace-pre-wrap text-body">{announcement.body}</p>
            <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
              <span>Created: {format(new Date(announcement.createdAt), "MMM d, yyyy")}</span>
              <span>Updated: {format(new Date(announcement.updatedAt), "MMM d, yyyy")}</span>
              {announcement.archivedAt && <span className="text-gray-500">Archived: {format(new Date(announcement.archivedAt), "MMM d, yyyy")}</span>}
            </div>
          </div>
        )}
      </div>
    </Reveal>
  );
}

function AnnouncementForm({ announcement, onSubmit, onCancel }: {
  announcement?: UniversityAnnouncement;
  onSubmit: (data: { title: string; body: string; publishedAt: string | null }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [publishedAt, setPublishedAt] = useState(toDateTimeLocal(announcement?.publishedAt));
  const [asDraft, setAsDraft] = useState(announcement ? announcement.publishedAt === null : false);
  const [loading, setLoading] = useState(false);
  const isEditing = !!announcement;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setLoading(true);
    // Draft = no publish time. Otherwise the chosen time, or now when left empty.
    const publishTime = asDraft ? null : publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString();
    onSubmit({ title: title.trim(), body: body.trim(), publishedAt: publishTime });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-white p-5 space-y-4">
      <h3 className="font-semibold">{isEditing ? "Edit Announcement" : "Create University Announcement"}</h3>
      <div className="space-y-2">
        <label className="text-sm font-medium">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Announcement title"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Body</label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Announcement content"
          rows={4}
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Publish At (optional)</label>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Input
            type="datetime-local"
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
            placeholder="Leave empty to publish immediately"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Leave empty to publish immediately. Set a future date to schedule.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={asDraft} onChange={(e) => setAsDraft(e.target.checked)} />
          Save as draft (not published yet)
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || !title.trim() || !body.trim()}>
          {loading ? "Saving..." : isEditing ? "Update Announcement" : "Create Announcement"}
        </Button>
      </div>
    </form>
  );
}

export function UniversityAnnouncementsManagementClient({ initialData }: { initialData: AnnouncementsManagementResult }) {
  const [announcements, setAnnouncements] = useState<UniversityAnnouncement[]>(
    initialData.ok ? initialData.data : []
  );
  const [editingAnnouncement, setEditingAnnouncement] = useState<UniversityAnnouncement | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initialData.ok) {
    return <LoadNotice message={initialData.message} />;
  }

  const handleEdit = (announcement: UniversityAnnouncement) => {
    setEditingAnnouncement(announcement);
    setShowCreateForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Archive this announcement? It can be restored later.")) return;
    const result = await archiveUniversityAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: new Date().toISOString(), status: "archived" as AnnouncementStatus } : a));
    }
  };

  const handleArchive = async (id: string) => {
    if (!confirm("Archive this published announcement?")) return;
    const result = await archiveUniversityAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: new Date().toISOString(), status: "archived" as AnnouncementStatus } : a));
    }
  };

  const handleRestore = async (id: string) => {
    const result = await restoreUniversityAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: null, status: a.publishedAt ? (new Date(a.publishedAt) > new Date() ? "scheduled" : "published") : "draft" } : a));
    }
  };

  const handlePublishNow = async (id: string) => {
    const result = await updateUniversityAnnouncementAction(id, { publishedAt: new Date().toISOString() });
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, publishedAt: new Date().toISOString(), archivedAt: null, status: "published" as AnnouncementStatus } : a));
    }
  };

  const handleSubmitForm = async (data: { title: string; body: string; publishedAt: string | null }) => {
    let result;
    if (editingAnnouncement) {
      result = await updateUniversityAnnouncementAction(editingAnnouncement.id, {
        title: data.title,
        body: data.body,
        publishedAt: data.publishedAt,
      });
    } else {
      result = await createUniversityAnnouncementAction(data);
    }
    if (result.ok) {
      setEditingAnnouncement(null);
      setShowCreateForm(false);
      // Refresh the page to get updated data
      window.location.reload();
    } else {
      alert(result.message);
    }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="University Announcements"
        description="Manage university-wide announcements visible to all departments and graduates."
      />
      {error && <div className="mb-4 rounded-2xl bg-destructive/10 p-4 text-destructive">{error}</div>}
      <div className="flex justify-between items-center mb-6">
        <div>
          {showCreateForm || editingAnnouncement ? (
            <AnnouncementForm
              announcement={editingAnnouncement ?? undefined}
              onSubmit={handleSubmitForm}
              onCancel={() => { setEditingAnnouncement(null); setShowCreateForm(false); }}
            />
          ) : (
            <Button onClick={() => setShowCreateForm(true)}><FileText className="mr-2 h-4 w-4" />Create Announcement</Button>
          )}
        </div>
      </div>
      {announcements.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No announcements yet. Create your first university announcement!
        </p>
      )}
      <div className="space-y-3">
        {announcements.map((a, i) => (
          <AnnouncementRow
            key={`${a.id}-${i}`}
            announcement={a}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onArchive={handleArchive}
            onRestore={handleRestore}
            onPublishNow={handlePublishNow}
          />
        ))}
      </div>
    </div>
  );
}
