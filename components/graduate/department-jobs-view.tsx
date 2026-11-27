"use client";

import { useState, FormEvent } from "react";
import { Reveal } from "@/components/shared/reveal";
import { createDepartmentJobAction, updateDepartmentJobAction, archiveDepartmentJobAction, restoreDepartmentJobAction, deleteDepartmentJobAction, getDepartmentJobDetailAction } from "@/lib/department/department-actions";
import { LoadNotice, PageHeader } from "./page-header";
import type { DepartmentJob, DepartmentJobDetail } from "@/lib/department/department-jobs-service";
import { cn } from "@/lib/utils";
import { ApprovalBadge, ReviewNote } from "@/components/shared/approval-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar, Plus, Edit, Trash2, Download, ChevronDown, ChevronUp, Eye, Users, Archive, RotateCcw, Briefcase } from "lucide-react";
import { format } from "date-fns";

function JobRow({ job, onView, onEdit, onArchive, onRestore, onDelete }: {
  job: DepartmentJob;
  onView: (id: string) => void;
  onEdit: (job: DepartmentJob) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Reveal className="group">
      <div className={cn("rounded-2xl border overflow-hidden hover:bg-muted/50 transition-colors", !job.active && "opacity-60 bg-muted/30")}>
        <div
          onClick={() => setExpanded(!expanded)}
          className="w-full flex flex-wrap items-center gap-x-4 gap-y-3 p-5 text-left cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-muted-foreground" />
              <p className="font-medium">{job.title}</p>
              <ApprovalBadge status={job.approvalStatus} />
              {!job.active && <span className="text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground">Archived</span>}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {job.company} · {job.location} · {job.industry}
            </p>
            <ReviewNote status={job.approvalStatus} note={job.reviewNote} />
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="rounded-full p-1 hover:bg-muted">
              {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            <span className="text-sm text-muted-foreground">{job.savedCount} interested</span>
            <Button variant="ghost" size="icon" onClick={() => onView(job.id)} title="View details"><Eye className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onEdit(job)} title="Edit"><Edit className="h-4 w-4" /></Button>
            {job.active ? (
              <Button variant="ghost" size="icon" onClick={() => onArchive(job.id)} title="Archive"><Archive className="h-4 w-4" /></Button>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => onRestore(job.id)} title="Restore"><RotateCcw className="h-4 w-4" /></Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => onDelete(job.id)} className="text-destructive" title="Delete"><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
        {expanded && (
          <div className="border-t px-5 pb-5">
            <p className="whitespace-pre-wrap text-body mb-4">{job.applyUrl}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
              <span>Posted: {format(new Date(job.postedAt), "MMM d, yyyy")}</span>
              <span>Created: {format(new Date(job.createdAt), "MMM d, yyyy")}</span>
              <span>Updated: {format(new Date(job.updatedAt), "MMM d, yyyy")}</span>
            </div>
          </div>
        )}
      </div>
    </Reveal>
  );
}

function JobForm({ job, onSubmit, onCancel }: {
  job?: DepartmentJob;
  onSubmit: (data: { title: string; company: string; location: string; industry: string; applyUrl: string }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(job?.title ?? "");
  const [company, setCompany] = useState(job?.company ?? "");
  const [location, setLocation] = useState(job?.location ?? "");
  const [industry, setIndustry] = useState(job?.industry ?? "");
  const [applyUrl, setApplyUrl] = useState(job?.applyUrl ?? "");
  const [loading, setLoading] = useState(false);
  const isEditing = !!job;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !location.trim() || !industry.trim() || !applyUrl.trim()) return;
    setLoading(true);
    onSubmit({ title: title.trim(), company: company.trim(), location: location.trim(), industry: industry.trim(), applyUrl: applyUrl.trim() });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-white p-5 space-y-4">
      <h3 className="font-semibold">{isEditing ? "Edit Job Posting" : "Create Job Posting"}</h3>
      <div className="space-y-2">
        <label className="text-sm font-medium">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Job title"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Company</label>
        <Input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Company name"
          required
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Location</label>
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, Country"
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Industry</label>
          <Input
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g., Technology, Healthcare"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Application URL</label>
        <Input
          type="url"
          value={applyUrl}
          onChange={(e) => setApplyUrl(e.target.value)}
          placeholder="https://company.com/careers/job-id"
          required
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading || !title.trim() || !company.trim() || !location.trim() || !industry.trim() || !applyUrl.trim()}>
          {loading ? "Saving..." : isEditing ? "Update Job" : "Create Job"}
        </Button>
      </div>
    </form>
  );
}

function JobDetailModal({ job, onClose }: { job: DepartmentJobDetail | null; onClose: () => void }) {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-semibold">{job.title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><span className="sr-only">Close</span>✕</Button>
        </div>
        <div className="space-y-4 text-body mb-6">
          <p><strong>Company:</strong> {job.company}</p>
          <p><strong>Location:</strong> {job.location}</p>
          <p><strong>Industry:</strong> {job.industry}</p>
          <p><strong>Apply URL:</strong> <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{job.applyUrl}</a></p>
          <p><strong>Status:</strong> {job.active ? "Active" : "Archived"} · <ApprovalBadge status={job.approvalStatus} /></p>
          <p><strong>Posted:</strong> {format(new Date(job.postedAt), "MMMM d, yyyy")}</p>
          <p><strong>Interested Graduates:</strong> {job.interestedGraduates.length}</p>
        </div>
        {job.interestedGraduates.length > 0 && (
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted">
                  <th className="p-3 text-left">Graduate</th>
                  <th className="p-3 text-left">Student Number</th>
                  <th className="p-3 text-left">Program</th>
                  <th className="p-3 text-left">Graduation Year</th>
                  <th className="p-3 text-left">Contact</th>
                  <th className="p-3 text-left">Saved</th>
                </tr>
              </thead>
              <tbody>
                {job.interestedGraduates.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3">{r.graduateName}</td>
                    <td className="p-3">{r.studentNumber}</td>
                    <td className="p-3">{r.program}</td>
                    <td className="p-3">{r.graduationYear}</td>
                    <td className="p-3">
                      {r.contactNumber && <div>{r.contactNumber}</div>}
                      {r.email && <div className="text-xs text-muted-foreground">{r.email}</div>}
                    </td>
                    <td className="p-3">{format(new Date(r.savedAt), "MMM d, yyyy")}</td>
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

export function JobsManagementClient({ initialData }: { initialData: Awaited<ReturnType<typeof import("@/lib/department/department-actions").getDepartmentJobsAction>> }) {
  const [jobs, setJobs] = useState<DepartmentJob[]>(initialData.ok ? initialData.data : []);
  const [editingJob, setEditingJob] = useState<DepartmentJob | null>(null);
  const [viewingJob, setViewingJob] = useState<DepartmentJobDetail | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (!initialData.ok) {
    return <LoadNotice message={initialData.message} />;
  }

  const handleView = async (id: string) => {
    const detailResult = await getDepartmentJobDetailAction(id);
    if (detailResult.ok) {
      setViewingJob(detailResult.data);
    } else {
      alert(detailResult.message);
    }
  };

  const handleEdit = (job: DepartmentJob) => {
    setEditingJob(job);
    setShowCreateForm(false);
  };

  const handleArchive = async (id: string) => {
    if (!confirm("Archive this job posting? It will no longer be visible to graduates.")) return;
    const result = await archiveDepartmentJobAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setJobs(prev => prev.map(j => j.id === id ? { ...j, active: false } : j));
    }
  };

  const handleRestore = async (id: string) => {
    const result = await restoreDepartmentJobAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setJobs(prev => prev.map(j => j.id === id ? { ...j, active: true } : j));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this job posting? This cannot be undone.")) return;
    const result = await deleteDepartmentJobAction(id);
    if (!result.ok) {
      alert(result.message);
    } else {
      setJobs(prev => prev.filter(j => j.id !== id));
    }
  };

  const handleSubmitForm = async (data: { title: string; company: string; location: string; industry: string; applyUrl: string }) => {
    let result;
    if (editingJob) {
      if (editingJob.approvalStatus === "APPROVED" && !confirm("Saving changes sends this job back to the university coordinator for approval. Graduates won't see it until it's approved again. Continue?")) return;
      result = await updateDepartmentJobAction(editingJob.id, data);
    } else {
      result = await createDepartmentJobAction(data);
    }
    if (result.ok) {
      setEditingJob(null);
      setShowCreateForm(false);
      window.location.reload();
    } else {
      alert(result.message);
    }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Job Opportunities"
        description="Post job opportunities for your department's graduates. New and edited posts are reviewed by the university coordinator before graduates see them."
      />
      <div className="flex justify-between items-center mb-6">
        <div>
          {showCreateForm || editingJob ? (
            <JobForm job={editingJob ?? undefined} onSubmit={handleSubmitForm} onCancel={() => { setEditingJob(null); setShowCreateForm(false); }} />
          ) : (
            <Button onClick={() => setShowCreateForm(true)}><Plus className="mr-2 h-4 w-4" />Post Job Opportunity</Button>
          )}
        </div>
      </div>
      {jobs.length === 0 && (
        <p className="mb-10 rounded-2xl bg-muted p-6 text-body">
          No job postings yet. Create your first job opportunity!
        </p>
      )}
      <div className="space-y-3">
        {jobs.map((j, i) => (
          <JobRow
            key={`${j.id}-${i}`}
            job={j}
            onView={handleView}
            onEdit={handleEdit}
            onArchive={handleArchive}
            onRestore={handleRestore}
            onDelete={handleDelete}
          />
        ))}
      </div>
      <JobDetailModal job={viewingJob} onClose={() => setViewingJob(null)} />
    </div>
  );
}
