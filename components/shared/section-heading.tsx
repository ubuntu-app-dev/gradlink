import { cn } from "@/lib/utils"

export function SectionHeading({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 className={cn("text-4xl font-medium tracking-tight text-balance md:text-5xl", className)} {...props} />
}
