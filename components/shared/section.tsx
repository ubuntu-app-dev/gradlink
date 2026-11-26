import { cn } from "@/lib/utils"
import { Container } from "./container"

type SectionProps = React.ComponentProps<"section"> & {
  /** Classes for the inner container (grids, flex layouts). */
  containerClassName?: string
  /** "none" lets a section set its own vertical padding. */
  spacing?: "default" | "none"
}

export function Section({ className, containerClassName, spacing = "default", children, ...props }: SectionProps) {
  return (
    <section className={cn(spacing === "default" && "pt-16 pb-12 md:pt-24 md:pb-16", className)} {...props}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  )
}
