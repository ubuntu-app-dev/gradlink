import { cn } from "@/lib/utils"

type BrowserFrameProps = {
  url: string
  /** Describes the illustration for screen readers. The contents are hidden from them. */
  label: string
  className?: string
  children: React.ReactNode
}

export function BrowserFrame({ url, label, className, children }: BrowserFrameProps) {
  return (
    <figure className={cn("m-0", className)}>
      <div role="img" aria-label={label} className="overflow-hidden rounded-xl border bg-white shadow-frame">
        <div className="flex items-center gap-1.5 border-b bg-muted px-3.5 py-2.5">
          {[0, 1, 2].map((i) => (<i key={i} className="size-2.5 rounded-full bg-muted-foreground/30" />))}
          <span className="ml-2.5 max-w-xs flex-1 rounded-full border bg-white px-3.5 py-0.5 text-xs text-muted-foreground">{url}</span>
        </div>
        <div aria-hidden="true">{children}</div>
      </div>
    </figure>
  )
}
