import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Check, Circle, Lock } from "lucide-react";
import { CountUp } from "@/components/shared/count-up";
import { Reveal } from "@/components/shared/reveal";
import type { ProfileCompletion } from "@/lib/profile/profile-completion";
import { cn } from "@/lib/utils";

/** A ring that draws itself to the percentage when it scrolls into view. */
function Ring({ percent }: { percent: number }) {
  return (
    <div className="relative size-36 shrink-0">
      <svg
        viewBox="0 0 120 120"
        className="size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          strokeWidth="10"
          className="stroke-muted"
        />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={100}
          style={{ "--offset": 100 - percent } as CSSProperties}
          className="stroke-primary [stroke-dashoffset:100] transition-[stroke-dashoffset] duration-[1400ms] ease-out group-data-[shown=true]/reveal:[stroke-dashoffset:var(--offset)] motion-reduce:[stroke-dashoffset:var(--offset)] motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-3xl font-medium tabular-nums">
        <CountUp to={percent} suffix="%" />
      </div>
    </div>
  );
}

export function ProfileCompletionCard({
  completion,
}: {
  completion: ProfileCompletion;
}) {
  const { percent, sections, next } = completion;
  return (
    <Reveal className="rounded-2xl border bg-white p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <Ring percent={percent} />
        <div>
          <h2 className="text-2xl font-medium tracking-tight">
            Your profile is {percent}% complete
          </h2>
          <p className="mt-2 max-w-[34em] text-body">
            {next ? (
              <>
                A complete profile helps your department keep accurate records.
                Next up:{" "}
                <b className="font-semibold text-foreground">{next.label}</b> (+
                {next.gain}%).
              </>
            ) : (
              "Everything is filled in. Thank you for keeping your record current."
            )}
          </p>
          {next && (
            <Link
              href={next.href}
              className="group mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-primary/90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              Complete your profile{" "}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>

      <ul className="m-0 mt-8 grid list-none gap-2 p-0 sm:grid-cols-2">
        {sections.map((s) => (
          <li key={s.id}>
            <Link
              href={s.href}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors hover:border-primary/50 hover:bg-primary-soft/40",
                s.done && "bg-muted/60",
              )}
            >
              {s.done ? (
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" aria-hidden="true" />
                </span>
              ) : (
                <Circle
                  className="size-5 shrink-0 text-muted-foreground/60"
                  aria-hidden="true"
                />
              )}
              <span className="font-medium">{s.label}</span>
              <span className="ml-auto flex items-center gap-1 text-muted-foreground">
                {s.locked ? (
                  <>
                    <Lock className="size-3" aria-hidden="true" /> From your
                    record
                  </>
                ) : s.done ? (
                  "Done"
                ) : (
                  `+${s.gain}%`
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
