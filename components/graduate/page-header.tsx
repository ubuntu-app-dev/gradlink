import { AlertCircle } from "lucide-react"

/** Page title block. `eyebrow` is the small burgundy line above the title (context: role, department…). */
export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: string
  description?: React.ReactNode
  eyebrow?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 motion-safe:animate-rise">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="text-3xl font-medium tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-[42em] text-body">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

/** Shown when a page's data can't be loaded. */
export function LoadNotice({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger-soft p-5 text-danger">
      <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
