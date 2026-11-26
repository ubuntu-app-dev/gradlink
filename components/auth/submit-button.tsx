import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

type SubmitButtonProps = {
  pending: boolean
  pendingLabel: string
  children: React.ReactNode
  className?: string
}

export function SubmitButton({ pending, pendingLabel, children, className }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground",
        "transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25 active:translate-y-0",
        "disabled:pointer-events-none disabled:opacity-70 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {pending ? pendingLabel : children}
    </button>
  )
}
