import { cn } from "@/lib/utils"

const labels = ["Weak", "Weak", "Fair", "Good", "Strong"]

/** Four segments that fill as the password gains length, an uppercase letter, a number and a symbol. */
export function PasswordStrength({ value }: { value: string }) {
  const score = [value.length >= 8, /[A-Z]/.test(value), /[0-9]/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length
  const label = value.length < 8 ? "Too short" : labels[score]
  return (
    <div className="space-y-1.5">
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full bg-muted transition-colors duration-300 motion-reduce:transition-none", value && i < score && (score >= 3 ? "bg-primary" : "bg-primary-tint"))} />
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {value ? `Password strength: ${label}` : "Use 8+ characters with an uppercase letter and a number."}
      </p>
    </div>
  )
}
