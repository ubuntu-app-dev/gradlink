"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { loginCoordinatorAction } from "@/lib/auth/actions"
import { coordinatorLoginSchema, type CoordinatorLoginValues } from "@/lib/auth/schemas"
import { FormAlert } from "./form-alert"
import { PasswordField } from "./password-field"
import { SubmitButton } from "./submit-button"
import { TextField } from "./text-field"

/** One form for both coordinator roles. The account decides where you land: /department or /university. */
export function CoordinatorLoginForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CoordinatorLoginValues>({
    resolver: zodResolver(coordinatorLoginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const result = await loginCoordinatorAction(values)
    if (!result.ok) return setFormError(result.message)
    router.push(result.redirectTo ?? "/department")
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      <TextField label="Work email" type="email" autoComplete="username" inputMode="email" error={errors.email?.message} {...register("email")} />
      <div className="space-y-2">
        <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Forgot password?</Link>
        </div>
      </div>
      <SubmitButton pending={isSubmitting} pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  )
}
