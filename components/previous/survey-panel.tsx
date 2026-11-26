import { surveyPreview as s } from "@/data/previews";
import { cn } from "@/lib/utils";

export function SurveyPanel() {
  return (
    <div className="space-y-4 p-6">
      <div>
        <p className="text-base font-semibold">{s.title}</p>
        <p className="text-xs text-muted-foreground">{s.subtitle}</p>
      </div>
      {s.progress.map((p, i) => (
        <div key={p.label}>
          <div className="mb-1 flex justify-between text-xs">
            <span>{p.label}</span>
            <span className="tabular-nums">{p.percent}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted">
            <div
              className={cn(
                "h-full origin-left scale-x-0 rounded-full transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none",
                p.className,
              )}
              style={{
                width: `${p.percent}%`,
                transitionDelay: `${300 + i * 180}ms`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
