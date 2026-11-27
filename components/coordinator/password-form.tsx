"use client";

import { useState } from "react";
import { changeCoordinatorPasswordAction as changeDepartment } from "@/lib/department/department-actions";
import { changeCoordinatorPasswordAction as changeUniversity } from "@/lib/university/university-actions";
import { PasswordField } from "@/components/auth/password-field";
import { PasswordStrength } from "@/components/auth/password-strength";
import { passwordChangeSchema } from "@/lib/graduate/graduate-schemas";
import { SaveBar, useSave } from "@/components/graduate/save-controls";

/** Change-password form for either coordinator role (checked here for quick feedback; the server re-validates). */
export function CoordinatorPasswordForm({ role }: { role: "department" | "university" }) {
  const change = role === "department" ? changeDepartment : changeUniversity;
  const [v, setV] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const { state, run, fail } = useSave();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const p = passwordChangeSchema.safeParse(v);
        if (!p.success) return fail("Check the highlighted fields.", Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message]).reverse()));
        if (await run(() => change(v), "Password changed. Other devices were signed out.")) {
          setV({ currentPassword: "", newPassword: "", confirmPassword: "" });
        }
      }}
      className="space-y-5"
    >
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        value={v.currentPassword}
        onChange={set("currentPassword")}
        error={state.errors?.currentPassword}
      />
      <div className="space-y-3">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          value={v.newPassword}
          onChange={set("newPassword")}
          error={state.errors?.newPassword}
        />
        <PasswordStrength value={v.newPassword} />
      </div>
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={v.confirmPassword}
        onChange={set("confirmPassword")}
        error={state.errors?.confirmPassword}
      />
      <SaveBar state={state} label="Change password" />
    </form>
  );
}
