import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { siteConfig } from "@/config/site"
import { authPanels, type AuthPanelKey } from "@/data/auth"
import { cn } from "@/lib/utils"

type AuthShellProps = {
  variant: AuthPanelKey
  title: string
  description: string
  children: React.ReactNode
  /** Links under the form: the other way in, or back. */
  footer?: React.ReactNode
}

/** Burgundy panel on the left (desktop), the form on the right. Staff sign-in gets the deepest ground and a "staff only" mark. */
export function AuthShell({ variant, title, description, children, footer }: AuthShellProps) {
  const panel = authPanels[variant]
  const staff = variant === "staff"

  return (
    <div className="grid min-h-screen lg:grid-cols-[5fr_6fr]">
      <aside data-tone="dark" className={cn("relative hidden flex-col overflow-hidden p-12 text-ink-foreground lg:flex", staff ? "bg-closing motion-safe:animate-shimmer" : "bg-hero")}>
        <svg aria-hidden="true" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full">
          <path d="M-20 760 C 160 820, 300 520, 420 600 S 560 380, 640 200" pathLength={1} fill="none" strokeWidth={1.5} className="stroke-white/25 [stroke-dasharray:1] motion-safe:animate-draw [animation-delay:200ms]" />
          <path d="M-20 840 C 200 880, 340 640, 470 700 S 580 520, 640 360" pathLength={1} fill="none" strokeWidth={1} className="stroke-white/15 [stroke-dasharray:1.02] motion-safe:animate-draw [animation-delay:600ms]" />
        </svg>
        <div className="relative z-10"><Logo tone="dark" /></div>
        <div className="relative z-10 mt-auto max-w-md">
          <p className="mb-4 text-sm font-medium tracking-[0.18em] text-ink-foreground/70 uppercase motion-safe:animate-rise">{panel.eyebrow}</p>
          <h2 className="mb-8 text-4xl leading-[1.1] font-medium tracking-tight text-balance motion-safe:animate-rise [animation-delay:120ms]">{panel.headline}</h2>
          <ul className="m-0 list-none space-y-3 p-0">
            {panel.points.map((p, i) => (
              <li key={p} className="flex gap-3 text-ink-foreground/80 motion-safe:animate-rise" style={{ animationDelay: `${300 + i * 120}ms` }}>
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-white/70" aria-hidden="true" />{p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 mt-14 text-sm text-ink-foreground/60">{siteConfig.institution} · {siteConfig.motto}</p>
      </aside>

      <main id="main" className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden"><Logo /></div>
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 motion-safe:animate-rise">
          {staff && (
            <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary-soft-foreground">
              <ShieldCheck className="size-4" aria-hidden="true" /> Staff only
            </span>
          )}
          <h1 className="text-3xl font-medium tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-2 text-body">{description}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 space-y-2 border-t pt-6 text-sm text-body">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
