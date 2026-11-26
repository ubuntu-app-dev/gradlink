import { Check } from "lucide-react";
import { BrowserFrame } from "@/components/shared/browser-frame";
import { StatusPill } from "@/components/shared/status-pill";
import { siteConfig } from "@/config/site";
import { dashboardPreview as d } from "@/data/previews";
import { cn } from "@/lib/utils";

export function DashboardPreview() {
  return (
    <div className="relative">
      <BrowserFrame
        url={d.url}
        label={d.label}
        className="motion-safe:animate-rise [animation-delay:350ms]"
      >
        <div className="grid sm:grid-cols-[150px_1fr]">
          <div className="hidden border-r bg-muted p-3 text-[13px] text-body sm:block">
            <b className="mx-2 mb-3.5 block font-semibold text-primary">
              {siteConfig.name}
            </b>
            {d.nav.map((item, i) => (
              <span
                key={item}
                className={cn(
                  "block rounded-lg px-2.5 py-1.5",
                  i === 0 && "border bg-white font-semibold text-foreground",
                )}
              >
                {item}
              </span>
            ))}
          </div>
          <div className="min-w-0 p-5">
            <p className="text-base font-semibold">{d.cohort}</p>
            <p className="mb-3.5 text-xs text-muted-foreground">{d.subtitle}</p>
            <div className="mb-4 grid grid-cols-3 gap-2.5">
              {d.kpis.map((k) => (
                <div key={k.label} className="rounded-lg bg-muted px-3 py-2.5">
                  <small className="block text-[11px] text-muted-foreground">
                    {k.label}
                  </small>
                  <strong className="text-xl font-semibold tabular-nums">
                    {k.value}
                  </strong>
                </div>
              ))}
            </div>
            <div className="mb-2 flex h-3 overflow-hidden rounded-full bg-muted">
              {d.distribution.map((s, i) => (
                <span
                  key={i}
                  className={cn(
                    "origin-left motion-safe:animate-grow",
                    s.className,
                  )}
                  style={{
                    width: `${s.percent}%`,
                    animationDelay: `${900 + i * 160}ms`,
                  }}
                />
              ))}
            </div>
            <table className="mt-3 w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-[11.5px] text-muted-foreground">
                  <th className="border-b p-2 font-medium">Graduate</th>
                  <th className="hidden border-b p-2 font-medium sm:table-cell">
                    Program
                  </th>
                  <th className="border-b p-2 font-medium">Status</th>
                  <th className="border-b p-2 text-right font-medium">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r, i) => (
                  <tr
                    key={r.name}
                    className="motion-safe:animate-rise [&:not(:last-child)>td]:border-b"
                    style={{ animationDelay: `${1100 + i * 120}ms` }}
                  >
                    <td className="p-2 whitespace-nowrap">{r.name}</td>
                    <td className="hidden p-2 whitespace-nowrap sm:table-cell">
                      {r.program}
                    </td>
                    <td className="p-2">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="p-2 text-right whitespace-nowrap">
                      {r.updated}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </BrowserFrame>

      {/* Floating chips (decorative) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-5 right-6 hidden motion-safe:animate-float sm:block"
      >
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-foreground shadow-chip">
          <Check className="size-3.5 text-primary" /> {d.chips.verified}
        </span>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 left-8 hidden motion-safe:animate-float [animation-delay:-3s] sm:block"
      >
        <span className="flex items-center gap-2 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-chip ring-1 ring-white/20">
          <span className="size-1.5 rounded-full bg-white" /> {d.chips.survey}
        </span>
      </div>
    </div>
  );
}
