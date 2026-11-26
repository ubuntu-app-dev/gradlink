/** Shown while the dashboard data loads. */
export function DashboardSkeleton() {
  const block = "animate-pulse rounded-2xl bg-muted motion-reduce:animate-none";
  return (
    <div
      aria-busy="true"
      aria-label="Loading your dashboard"
      className="space-y-8"
    >
      <div className="space-y-3">
        <div className={`${block} h-4 w-48`} />
        <div className={`${block} h-10 w-72`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <div className={`${block} h-72`} />
          <div className={`${block} h-48`} />
          <div className={`${block} h-56`} />
        </div>
        <div className="space-y-6">
          <div className={`${block} h-56`} />
          <div className={`${block} h-56`} />
        </div>
      </div>
    </div>
  );
}
