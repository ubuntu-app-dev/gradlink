"use client";

import { useState } from "react";
import { Reveal } from "@/components/shared/reveal";
import { changeCoordinatorPasswordAction } from "@/lib/university/university-actions";
import { LoadNotice, PageHeader } from "./page-header";
import { coordinatorSignOutAction } from "@/lib/auth/actions";
import { PasswordField } from "@/components/auth/password-field";
import { PasswordStrength } from "@/components/auth/password-strength";
import { SaveBar, useSave } from "./save-controls";
import { Button } from "@/components/ui/button";

function PasswordForm({ demoHint }: { demoHint?: string }) {
  const [v, setV] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const { state, run, fail } = useSave();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        // Password change handling
        if (v.currentPassword.trim() || v.newPassword.trim() || v.confirmPassword.trim()) {
          if (v.newPassword !== v.confirmPassword) return fail("Passwords don't match.");
          if (await run(() => changeCoordinatorPasswordAction(v), "Password changed.")) {
            setV({ currentPassword: "", newPassword: "", confirmPassword: "" });
          }
        } else {
          // No-op when form is empty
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

export function UniversitySettingsView({ initialData }: { initialData: Awaited<ReturnType<typeof import("@/lib/university/university-actions").getUniversitySettingsAction>> }) {
  if (!initialData.ok) {
    return <LoadNotice message={initialData.message} />;
  }

  const { profile } = initialData;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Account Settings" description="Manage your university coordinator account." />

      <section className="mb-10">
        <Reveal className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 font-semibold">Account Information</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Email</dt>
              <dd className="font-medium">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Role</dt>
              <dd className="font-medium">{profile.role}</dd>
            </div>
          </dl>
        </Reveal>
      </section>

      <section className="mb-10">
        <Reveal className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 font-semibold">Change Password</h2>
          <PasswordForm demoHint="Demo: any 8+ character password works" />
        </Reveal>
      </section>

      <section>
        <Reveal className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 font-semibold">Danger Zone</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Once you sign out, you&apos;ll need to sign in again to access the coordinator dashboard.
          </p>
          <form action={coordinatorSignOutAction}>
            <Button type="submit" variant="outline" className="w-full">
              Sign Out
            </Button>
          </form>
        </Reveal>
      </section>
    </div>
  );
}