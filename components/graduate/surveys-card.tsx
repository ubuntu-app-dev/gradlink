import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import type { SurveyAssignment, SurveyStatus } from "@/types/graduate";

const action: Record<SurveyStatus, string | null> = {
  "Not Started": "Start",
  "In Progress": "Continue",
  Submitted: "View",
  Closed: null,
};
const chip: Record<SurveyStatus, string> = {
  "Not Started": "border text-body",
  "In Progress": "bg-primary-soft text-primary-soft-foreground",
  Submitted: "bg-primary text-primary-foreground",
  Closed: "border border-dashed text-muted-foreground",
};

export function SurveysCard({ surveys }: { surveys: SurveyAssignment[] }) {
  const open = surveys.filter(
    (s) => s.status === "Not Started" || s.status === "In Progress",
  ).length;
  return (
    <Reveal delay={150} className="rounded-2xl border bg-white p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-medium tracking-tight">Tracer surveys</h2>
        <p className="text-sm text-muted-foreground">
          {open === 0 ? "Nothing waiting for you" : `${open} waiting for you`}
        </p>
      </div>
      <ul className="m-0 list-none divide-y p-0">
        {surveys.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">{s.title}</p>
              <p className="text-sm text-muted-foreground">{s.dueLabel}</p>
              {s.status === "In Progress" && s.progress != null && (
                <div
                  className="mt-2 h-1.5 w-full max-w-60 rounded-full bg-muted"
                  role="progressbar"
                  aria-label={`${s.title} progress`}
                  aria-valuenow={s.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full origin-left scale-x-0 rounded-full bg-primary transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none"
                    style={{
                      width: `${s.progress}%`,
                      transitionDelay: "400ms",
                    }}
                  />
                </div>
              )}
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-sm font-medium",
                chip[s.status],
              )}
            >
              {s.status}
            </span>
            {action[s.status] && (
              <Link
                href={`/graduate/surveys/${s.id}`}
                className="inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-medium transition-colors hover:bg-muted"
              >
                {action[s.status]}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
