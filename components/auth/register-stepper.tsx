import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

/** Three numbered steps joined by a line that fills as you move forward. */
export function RegisterStepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="relative m-0 mb-8 flex list-none justify-between p-0">
      <span aria-hidden="true" className="absolute top-4 right-4 left-4 h-0.5 bg-border" />
      <span
        aria-hidden="true"
        className="absolute top-4 left-4 h-0.5 bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{ width: `calc((100% - 2rem) * ${current / (steps.length - 1)})` }}
      />
      {steps.map((label, i) => (
        <li key={label} aria-current={i === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full border-2 bg-background text-sm font-semibold transition-colors duration-300",
              i < current && "border-primary bg-primary text-primary-foreground",
              i === current && "border-primary text-primary",
              i > current && "text-muted-foreground",
            )}
          >
            {i < current ? <Check className="size-4" aria-hidden="true" /> : i + 1}
          </span>
          <span className={cn("max-w-24 text-xs font-medium", i === current ? "text-foreground" : "text-muted-foreground")}>{label}</span>
        </li>
      ))}
    </ol>
  )
}
