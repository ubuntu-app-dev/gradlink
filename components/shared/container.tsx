import { cn } from "@/lib/utils"

/** The page's single content column: 1200px of content with 24px margins on both sides. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-page px-6", className)} {...props} />
}
