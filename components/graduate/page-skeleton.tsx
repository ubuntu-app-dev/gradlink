/** Shown while a page's data loads. */
export function PageSkeleton() {
  const block = "animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="space-y-3"><div className={`${block} h-10 w-64`} /><div className={`${block} h-4 w-96 max-w-full`} /></div>
      <div className={`${block} h-48`} />
      <div className={`${block} h-64`} />
    </div>
  )
}
