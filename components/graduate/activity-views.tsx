import Link from "next/link"
import { connection } from "next/server"
import { Reveal } from "@/components/shared/reveal"
import { readAnnouncements, readEvents, readJobs, readNotifications, readSurveys } from "@/lib/graduate/graduate-service"
import { cn } from "@/lib/utils"
import type { SurveyAssignment, SurveyStatus } from "@/types/graduate"
import { AnnouncementList, EventList, NotificationList } from "./activity-lists"
import { JobBoard } from "./job-board"
import { LoadNotice, PageHeader } from "./page-header"

const chip: Record<SurveyStatus, string> = { "Not Started": "border text-body", "In Progress": "bg-primary-soft text-primary-soft-foreground", Submitted: "bg-primary text-primary-foreground", Closed: "border border-dashed text-muted-foreground" }
const verb: Record<SurveyStatus, string | null> = { "Not Started": "Start", "In Progress": "Continue", Submitted: "View", Closed: null }

function SurveyGroup({ title, items }: { title: string; items: SurveyAssignment[] }) {
  if (items.length === 0) return null
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <ul className="m-0 list-none space-y-3 p-0">
        {items.map((s, i) => (
          <li key={s.id}>
            <Reveal delay={i * 80} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-white p-5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.title}</p>
                <p className="text-sm text-muted-foreground">{s.dueLabel}</p>
                {s.status === "In Progress" && s.progress != null && (
                  <div className="mt-2 h-1.5 w-full max-w-60 rounded-full bg-muted" role="progressbar" aria-label={`${s.title} progress`} aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full origin-left scale-x-0 rounded-full bg-primary transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none" style={{ width: `${s.progress}%`, transitionDelay: "300ms" }} />
                  </div>
                )}
              </div>
              <span className={cn("rounded-full px-3 py-1 text-sm font-medium", chip[s.status])}>{s.status}</span>
              {verb[s.status] && <Link href={`/graduate/surveys/${s.id}`} className="inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-medium transition-colors hover:bg-muted">{verb[s.status]}</Link>}
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}

export async function SurveysView() {
  await connection()
  const r = await readSurveys()
  if (!r.ok) return <LoadNotice message={r.message} />
  const todo = r.data.filter((s) => s.status === "Not Started" || s.status === "In Progress")
  return (
    <div className="max-w-3xl">
      <PageHeader title="Tracer surveys" description="Short surveys that help the university see where its graduates are. You can save and finish later." />
      {todo.length === 0 && <p className="mb-10 rounded-2xl bg-muted p-6 text-body">Nothing is waiting for you.</p>}
      <SurveyGroup title="Waiting for you" items={todo} />
      <SurveyGroup title="Done or closed" items={r.data.filter((s) => !todo.includes(s))} />
    </div>
  )
}

export async function JobsView() {
  await connection()
  const r = await readJobs()
  if (!r.ok) return <LoadNotice message={r.message} />
  return (<div><PageHeader title="Job opportunities" description="Openings shared with the university. You apply on the employer's own page." /><JobBoard jobs={r.data} /></div>)
}

export async function AnnouncementsView() {
  await connection()
  const r = await readAnnouncements()
  if (!r.ok) return <LoadNotice message={r.message} />
  return (<div className="max-w-3xl"><PageHeader title="Announcements" description="News from the university and from your department." /><AnnouncementList items={r.data} /></div>)
}

export async function EventsView() {
  await connection()
  const r = await readEvents()
  if (!r.ok) return <LoadNotice message={r.message} />
  return (<div><PageHeader title="Alumni events" description="Reunions, workshops and career fairs. Register to let the organizers know you're coming." /><EventList events={r.data} /></div>)
}

export async function NotificationsView() {
  await connection()
  const r = await readNotifications()
  if (!r.ok) return <LoadNotice message={r.message} />
  return (<div className="max-w-3xl"><PageHeader title="Notifications" description="Reminders and updates about your account." /><NotificationList items={r.data} /></div>)
}
