import { connection } from "next/server";
import { Reveal } from "@/components/shared/reveal";
import { getDepartmentSettingsAction } from "@/lib/department/department-actions";
import { LoadNotice, PageHeader } from "./page-header";
import { coordinatorSignOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { PasswordForm } from "./department-password-form";

export async function SettingsView() {
  await connection();
  const result = await getDepartmentSettingsAction();

  if (!result.ok) {
    return <LoadNotice message={result.message} />;
  }

  const { email, departmentName } = result.data;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Account Settings" description="Manage your department coordinator account." />

      <section className="mb-10">
        <Reveal className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 font-semibold">Account Information</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Email</dt>
              <dd className="font-medium">{email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Department</dt>
              <dd className="font-medium">{departmentName ?? "Not assigned"}</dd>
            </div>
          </dl>
        </Reveal>
      </section>

      <section className="mb-10">
        <Reveal className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 font-semibold">Change Password</h2>
          <PasswordForm />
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