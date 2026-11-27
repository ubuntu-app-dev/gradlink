"use client";

import { useState, FormEvent } from "react";
import { Reveal } from "@/components/shared/reveal";
import { createDepartmentAnnouncementAction, archiveDepartmentAnnouncementAction, updateDepartmentAnnouncementAction, restoreDepartmentAnnouncementAction } from "@/lib/department/department-actions";
import { LoadNotice, PageHeader } from "./page-header";
import type { DepartmentAnnouncement, AnnouncementStatus, AnnouncementsManagementResult } from "@/lib/department/department-announcements-service";
import { cn } from "@/lib/utils";
import { toDateTimeLocal } from "@/lib/format/relative-time";
import { ApprovalBadge, ReviewNote } from "@/components/shared/approval-badge";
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
  announcement: DepartmentAnnouncement;
  onDelete: (id: string) => void;
  onEdit: (announcement: DepartmentAnnouncement) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onPublishNow: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isUniversity = announcement.scope === "UNIVERSITY";
  const canEdit = !isUniversity;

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
                isUniversity
                  ? "bg-blue-100 text-blue-800"
                  : "bg-primary-soft text-primary-soft-foreground"
              )}>
                {isUniversity ? "University" : "Department"}
              </span>
              {/* Until approved, "Published" would be misleading: graduates can't see it yet. */}
              {(isUniversity || announcement.approvalStatus === "APPROVED" || announcement.status === "draft" || announcement.status === "archived") &&
                getStatusBadge(announcement.status)}
              {!isUniversity && <ApprovalBadge status={announcement.approvalStatus} />}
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
            <ReviewNote status={announcement.approvalStatus} note={announcement.reviewNote} />
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="rounded-full p-1 hover:bg-muted">
              {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            {canEdit && (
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
            )}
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
  announcement?: DepartmentAnnouncement;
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
      <h3 className="font-semibold">{isEditing ? "Edit Announcement" : "Create Department Announcement"}</h3>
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
          Leave empty to publish as soon as it&apos;s approved. Set a future date to schedule.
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

export function AnnouncementsManagementClient({ initialData }: { initialData: AnnouncementsManagementResult }) {
  const [announcements, setAnnouncements] = useState<DepartmentAnnouncement[]>(
    initialData.ok ? initialData.data : []
  );
  const [editingAnnouncement, setEditingAnnouncement] = useState<DepartmentAnnouncement | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initialData.ok) {
    return <LoadNotice message={initialData.message} />;
  }

  const handleEdit = (announcement: DepartmentAnnouncement) => {
    setEditingAnnouncement(announcement);
    setShowCreateForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Archive this announcement? It can be restored later.")) return;
    const result = await archiveDepartmentAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: new Date().toISOString(), status: "archived" as AnnouncementStatus } : a));
    }
  };

  const handleArchive = async (id: string) => {
    if (!confirm("Archive this published announcement?")) return;
    const result = await archiveDepartmentAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: new Date().toISOString(), status: "archived" as AnnouncementStatus } : a));
    }
  };

  const handleRestore = async (id: string) => {
    const result = await restoreDepartmentAnnouncementAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, archivedAt: null, status: a.publishedAt ? (new Date(a.publishedAt) > new Date() ? "scheduled" : "published") : "draft" } : a));
    }
  };

  const handlePublishNow = async (id: string) => {
    const result = await updateDepartmentAnnouncementAction(id, { publishedAt: new Date().toISOString() });
    if (!result.ok) {
      alert(result.message);
    } else {
      setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, publishedAt: new Date().toISOString(), archivedAt: null, status: "published" as AnnouncementStatus } : a));
    }
  };

  const handleSubmitForm = async (data: { title: string; body: string; publishedAt: string | null }) => {
    let result;
    if (editingAnnouncement) {
      const contentChanged = data.title !== editingAnnouncement.title || data.body !== editingAnnouncement.body;
      if (contentChanged && editingAnnouncement.approvalStatus === "APPROVED" && !confirm("Changing the title or body sends this announcement back to the university coordinator for approval. Continue?")) return;
      result = await updateDepartmentAnnouncementAction(editingAnnouncement.id, {
        title: data.title,
        body: data.body,
        publishedAt: data.publishedAt,
      });
    } else {
      result = await createDepartmentAnnouncementAction(data);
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
        title="Announcements"
        description="Manage announcements for your department. New announcements, and edits to the title or body, are reviewed by the university coordinator before graduates see them. University announcements are read-only."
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
          No announcements yet. Create your first announcement!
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
