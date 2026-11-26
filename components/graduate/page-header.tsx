export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 motion-safe:animate-rise">
      <div>
        <h1 className="text-3xl font-medium tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-[40em] text-body">{description}</p>}
      </div>
      {children}
    </header>
  )
}

/** Shown when a page's data can't be loaded (for example before AUTH_DEMO is on). */
export function LoadNotice({ message }: { message: string }) {
  return <p role="status" className="rounded-2xl bg-muted p-6 text-body">{message}</p>
}
