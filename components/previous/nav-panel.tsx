import { cn } from "@/lib/utils";

/** A role's dashboard sidebar. Items rise in one after another each time the tab opens. */
export function NavPanel({ items }: { items: string[] }) {
  return (
    <div className="grid sm:grid-cols-[210px_1fr]">
      <ul className="m-0 list-none space-y-1 border-r bg-muted p-3 text-[13px] text-body">
        {items.map((item, i) => (
          <li
            key={item}
            className={cn(
              "rounded-lg px-3 py-2 motion-safe:animate-rise",
              i === 0 && "border bg-white font-semibold text-primary",
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            {item}
          </li>
        ))}
      </ul>
      <div className="hidden space-y-3 p-5 sm:block">
        <div className="h-4 w-1/2 rounded-full bg-muted" />
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 rounded-lg bg-primary-soft" />
          ))}
        </div>
        {[80, 64, 72, 48].map((w, i) => (
          <div
            key={i}
            className="h-3 rounded-full bg-muted"
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
    </div>
  );
}
