"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarDays, Check, MapPin } from "lucide-react"
import { markAllNotificationsReadAction, markNotificationReadAction, toggleEventAction } from "@/lib/graduate/graduate-actions"
import { cn } from "@/lib/utils"
import type { Announcement, AppNotification, GraduateEvent } from "@/types/graduate"

export function AnnouncementList({ items }: { items: Announcement[] }) {
  const [filter, setFilter] = useState<"All" | Announcement["source"]>("All")
  const shown = items.filter((a) => filter === "All" || a.source === filter)
  return (
    <div>
      <div role="group" aria-label="Filter announcements" className="mb-6 flex flex-wrap gap-2">
        {(["All", "University", "Department"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn("h-10 rounded-full border px-4 text-sm font-medium transition-colors", filter === f ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{f}</button>
        ))}
      </div>
      <ul className="m-0 list-none space-y-4 p-0">
        {shown.map((a, i) => (
          <li key={a.id} className="rounded-2xl border bg-white p-6 motion-safe:animate-rise" style={{ animationDelay: `${Math.min(i, 5) * 60}ms` }}>
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">{a.source} · {a.dateLabel}</p>
            <h2 className="mt-1 text-lg font-medium tracking-tight">{a.title}</h2>
            <p className="mt-2 text-body">{a.excerpt}</p>
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-2xl bg-muted p-6 text-body">Nothing here yet.</li>}
      </ul>
    </div>
  )
}

export function EventList({ events }: { events: GraduateEvent[] }) {
  const router = useRouter()
  const [registered, setRegistered] = useState<Record<string, boolean>>(Object.fromEntries(events.map((e) => [e.id, e.registered])))
  const [message, setMessage] = useState<string | null>(null)

  async function toggle(e: GraduateEvent) {
    setMessage(null)
    const was = registered[e.id]
    setRegistered((r) => ({ ...r, [e.id]: !was }))
    const res = await toggleEventAction({ id: e.id })
    if (!res.ok) { setRegistered((r) => ({ ...r, [e.id]: was })); return setMessage(res.message) }
    setMessage(`${e.title}: ${res.message ?? "Saved."}`)
    router.refresh()
  }

  return (
    <div>
      <p aria-live="polite" className="mb-4 min-h-5 text-sm text-primary-soft-foreground">{message}</p>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {events.map((e, i) => (
          <li key={e.id} className="flex flex-col rounded-2xl border bg-white p-6 motion-safe:animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
            <p className="flex items-center gap-2 text-sm font-semibold text-primary"><CalendarDays className="size-4" aria-hidden="true" />{e.dateLabel} · {e.timeLabel}</p>
            <h2 className="mt-2 text-lg font-medium tracking-tight">{e.title}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-3.5" aria-hidden="true" />{e.venue}</p>
            <p className="mt-3 flex-1 text-body">{e.description}</p>
            <button type="button" onClick={() => toggle(e)} aria-pressed={registered[e.id]} className={cn("mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors", registered[e.id] ? "border border-foreground/70 hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/90")}>
              {registered[e.id] ? <><Check className="size-4" aria-hidden="true" /> Registered. Cancel</> : "Register"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function NotificationList({ items }: { items: AppNotification[] }) {
  const router = useRouter()
  const [read, setRead] = useState<Set<string>>(new Set(items.filter((n) => !n.unread).map((n) => n.id)))
  const unread = items.filter((n) => !read.has(n.id)).length

  async function markOne(id: string) {
    setRead((s) => new Set(s).add(id))
    await markNotificationReadAction({ id })
    router.refresh()
  }
  async function markAll() {
    setRead(new Set(items.map((n) => n.id)))
    await markAllNotificationsReadAction()
    router.refresh()
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">{unread === 0 ? "You're all caught up" : `${unread} unread`}</p>
        <button type="button" onClick={markAll} disabled={unread === 0} className="h-10 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50">Mark all as read</button>
      </div>
      <ul className="m-0 list-none space-y-3 p-0">
        {items.map((n) => {
          const isRead = read.has(n.id)
          return (
            <li key={n.id} className={cn("flex items-start gap-4 rounded-2xl border p-5 transition-colors", isRead ? "bg-white" : "border-primary/30 bg-primary-soft/50")}>
              <span aria-hidden="true" className={cn("mt-2 size-2 shrink-0 rounded-full", isRead ? "bg-border" : "bg-primary")} />
              <div className="min-w-0 flex-1">
                <p className={cn(!isRead && "font-medium")}>{!isRead && <span className="sr-only">Unread: </span>}{n.message}</p>
                <p className="mt-1 text-sm text-muted-foreground">{n.timeLabel}</p>
              </div>
              {!isRead && <button type="button" onClick={() => markOne(n.id)} className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">Mark as read</button>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
