"use client";

import { useState } from "react";
import { changeCoordinatorPasswordAction } from "@/lib/department/department-actions";
import { PasswordField } from "@/components/auth/password-field";
import { PasswordStrength } from "@/components/auth/password-strength";
import { passwordChangeSchema } from "@/lib/graduate/graduate-schemas";
import { SaveBar, useSave } from "./save-controls";

/** Change-password form for department coordinators (client side; the server re-validates). */
export function PasswordForm({ demoHint }: { demoHint?: string }) {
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
        if (await run(() => changeCoordinatorPasswordAction(v), "Password changed.")) {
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
        hint={demoHint}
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
