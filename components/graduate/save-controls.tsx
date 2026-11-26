"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GraduateActionResult } from "@/types/graduate"

export type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string; errors?: Record<string, string> }

/** Runs a server action, tracks its state, and refreshes the page data after a successful save. */
export function useSave() {
  const router = useRouter()
  const [state, setState] = useState<SaveState>({ status: "idle" })

  async function run(action: () => Promise<GraduateActionResult>, okMessage = "Saved") {
    setState({ status: "saving" })
    const res = await action()
    if (!res.ok) {
      setState({ status: "error", message: res.message, errors: res.errors })
      return false
    }
    setState({ status: "saved", message: res.message ?? okMessage })
    router.refresh()
    return true
  }

  return { state, run, fail: (message: string, errors?: Record<string, string>) => setState({ status: "error", message, errors }), reset: () => setState({ status: "idle" }) }
}

export function SaveBar({ state, label = "Save", disabled }: { state: SaveState; label?: string; disabled?: boolean }) {
  const saving = state.status === "saving"
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <button
        type="submit"
        disabled={saving || disabled}
        aria-busy={saving}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        {saving && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {saving ? "Saving…" : label}
      </button>
      <p aria-live="polite" className={cn("flex items-center gap-1.5 text-sm", state.status === "error" ? "text-destructive" : "text-primary-soft-foreground")}>
        {state.status === "saved" && <Check className="size-4" aria-hidden="true" />}
        {state.message}
      </p>
    </div>
  )
}
