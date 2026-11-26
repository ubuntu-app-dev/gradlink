"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { loginGraduateAction } from "@/lib/auth/actions"
import { graduateLoginSchema, type GraduateLoginValues } from "@/lib/auth/schemas"
import { FormAlert } from "./form-alert"
import { PasswordField } from "./password-field"
import { SubmitButton } from "./submit-button"
import { TextField } from "./text-field"

export function GraduateLoginForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<GraduateLoginValues>({
    resolver: zodResolver(graduateLoginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const result = await loginGraduateAction(values)
    if (!result.ok) return setFormError(result.message)
    router.push(result.redirectTo ?? "/graduate")
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      <TextField label="Email" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register("email")} />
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
