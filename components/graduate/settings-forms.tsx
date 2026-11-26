"use client"

import { useState } from "react"
import { LogOut } from "lucide-react"
import { PasswordField } from "@/components/auth/password-field"
import { PasswordStrength } from "@/components/auth/password-strength"
import { changePasswordAction, savePrefsAction, signOutAction } from "@/lib/graduate/graduate-actions"
import { passwordChangeSchema } from "@/lib/graduate/graduate-schemas"
import type { NotificationPrefs } from "@/types/graduate"
import { SaveBar, useSave } from "./save-controls"

export function PasswordForm({ demoHint }: { demoHint?: string }) {
  const [v, setV] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const { state, run, fail } = useSave()
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })

  return (
    <form noValidate onSubmit={async (e) => {
      e.preventDefault()
      const p = passwordChangeSchema.safeParse(v)
      if (!p.success) return fail("Check the highlighted fields.", Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message]).reverse()))
      if (await run(() => changePasswordAction(v), "Password changed.")) setV({ currentPassword: "", newPassword: "", confirmPassword: "" })
    }} className="space-y-5">
      <PasswordField label="Current password" autoComplete="current-password" value={v.currentPassword} onChange={set("currentPassword")} hint={demoHint} error={state.errors?.currentPassword} />
      <div className="space-y-3">
        <PasswordField label="New password" autoComplete="new-password" value={v.newPassword} onChange={set("newPassword")} error={state.errors?.newPassword} />
        <PasswordStrength value={v.newPassword} />
      </div>
      <PasswordField label="Confirm new password" autoComplete="new-password" value={v.confirmPassword} onChange={set("confirmPassword")} error={state.errors?.confirmPassword} />
      <SaveBar state={state} label="Change password" />
    </form>
  )
}

const prefLabels: [keyof NotificationPrefs, string, string][] = [
  ["surveys", "Survey reminders", "Tell me when a tracer survey opens or is about to close."],
  ["announcements", "Announcements", "News from the university and my department."],
  ["jobs", "Job openings", "Openings that may suit my program."],
  ["events", "Event reminders", "Alumni events I registered for."],
]

export function PrefsForm({ initial }: { initial: NotificationPrefs }) {
  const [prefs, setPrefs] = useState(initial)
  const { state, run } = useSave()
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await run(() => savePrefsAction(prefs), "Preferences saved.") }}>
      <ul className="m-0 list-none space-y-3 p-0">
        {prefLabels.map(([key, title, hint]) => (
          <li key={key}>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border bg-white px-4 py-3">
              <span><span className="block font-medium">{title}</span><span className="block text-sm text-muted-foreground">{hint}</span></span>
              <input type="checkbox" role="switch" checked={prefs[key]} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} className="peer sr-only" />
              <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20 motion-reduce:transition-none peer-checked:[&>span]:translate-x-5">
                <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none" />
              </span>
            </label>
          </li>
        ))}
      </ul>
      <SaveBar state={state} label="Save preferences" />
    </form>
  )
}

/** A form with a server action, so it works even before the page's scripts have loaded. */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOutAction}>
      <button type="submit" className={className ?? "inline-flex h-11 items-center gap-2 rounded-full border border-foreground/70 px-5 text-sm font-medium transition-colors hover:bg-muted"}>
        <LogOut className="size-4" aria-hidden="true" /> Sign out
      </button>
    </form>
  )
}
