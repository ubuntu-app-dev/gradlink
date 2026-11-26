"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Bookmark, BookmarkCheck } from "lucide-react"
import { inputClassName } from "@/components/auth/text-field"
import { toggleSavedJobAction } from "@/lib/graduate/graduate-actions"
import { cn } from "@/lib/utils"
import type { JobPosting } from "@/types/graduate"

export function JobBoard({ jobs }: { jobs: JobPosting[] }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [location, setLocation] = useState("")
  const [industry, setIndustry] = useState("")
  const [savedOnly, setSavedOnly] = useState(false)
  const [saved, setSaved] = useState<Set<string>>(new Set(jobs.filter((j) => j.saved).map((j) => j.id)))
  const [error, setError] = useState<string | null>(null)

  const locations = [...new Set(jobs.map((j) => j.location))].sort()
  const industries = [...new Set(jobs.map((j) => j.industry))].sort()
  const shown = jobs.filter((j) =>
    (!query || `${j.title} ${j.company}`.toLowerCase().includes(query.toLowerCase())) && (!location || j.location === location) && (!industry || j.industry === industry) && (!savedOnly || saved.has(j.id)),
  )

  async function toggle(id: string) {
    setError(null)
    const flip = (on: boolean) => setSaved((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n })
    const wasSaved = saved.has(id)
    flip(!wasSaved) // show it at once, undo if the server says no
    const res = await toggleSavedJobAction({ id })
    if (!res.ok) { flip(wasSaved); setError(res.message) } else router.refresh()
  }

  return (
    <div>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_12rem_12rem]">
        <input type="search" aria-label="Search jobs" placeholder="Search by job or company" value={query} onChange={(e) => setQuery(e.target.value)} className={inputClassName} />
        <select aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClassName}><option value="">All locations</option>{locations.map((l) => <option key={l}>{l}</option>)}</select>
        <select aria-label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputClassName}><option value="">All industries</option>{industries.map((i) => <option key={i}>{i}</option>)}</select>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">{shown.length} {shown.length === 1 ? "job" : "jobs"}</p>
        <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)} className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors", savedOnly ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-muted")}>
          <BookmarkCheck className="size-4" aria-hidden="true" /> Saved jobs ({saved.size})
        </button>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-muted p-6 text-body">No jobs match. Try clearing a filter.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {shown.map((j, i) => (
            <li key={j.id} className="flex flex-col rounded-2xl border bg-white p-6 motion-safe:animate-rise" style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}>
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-lg font-medium tracking-tight">{j.title}</h2><p className="text-body">{j.company}</p></div>
                <button type="button" onClick={() => toggle(j.id)} aria-pressed={saved.has(j.id)} aria-label={`${saved.has(j.id) ? "Unsave" : "Save"} ${j.title}`} className="grid size-10 shrink-0 place-items-center rounded-full border transition-colors hover:bg-muted">
                  {saved.has(j.id) ? <BookmarkCheck className="size-5 text-primary" aria-hidden="true" /> : <Bookmark className="size-5" aria-hidden="true" />}
                </button>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{j.location} · {j.industry}{j.postedLabel ? ` · ${j.postedLabel}` : ""}</p>
              <a href={j.applyUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-10 w-fit items-center gap-1.5 rounded-full border border-foreground/70 px-4 text-sm font-medium transition-colors hover:bg-muted">
                Apply on the employer&apos;s page <ArrowUpRight className="size-4" aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
