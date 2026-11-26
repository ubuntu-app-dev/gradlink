import { timelinePreview } from "@/data/previews";
import { cn } from "@/lib/utils";

export function TimelinePanel() {
  return (
    <ol className="m-0 list-none p-6">
      {timelinePreview.map((e, i) => (
        <li
          key={e.title}
          className="relative translate-x-3 pb-5 pl-7 opacity-0 transition-[opacity,transform] duration-700 last:pb-0 group-data-[shown=true]/reveal:translate-x-0 group-data-[shown=true]/reveal:opacity-100 motion-reduce:translate-x-0 motion-reduce:opacity-100 motion-reduce:transition-none"
          style={{ transitionDelay: `${250 + i * 200}ms` }}
        >
          {i < timelinePreview.length - 1 && (
            <span className="absolute top-3 left-[5px] h-full w-px bg-border" />
          )}
          <span
            className={cn(
              "absolute top-1.5 left-0 size-[11px] rounded-full",
              e.highlight ? "bg-primary" : "bg-primary-faint",
            )}
          />
          <div className="text-sm font-semibold">{e.title}</div>
          <div className="text-xs text-muted-foreground">{e.detail}</div>
        </li>
      ))}
    </ol>
  );
}
