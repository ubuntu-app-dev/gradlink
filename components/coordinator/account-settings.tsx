import { connection } from "next/server";
import { Building2, LogOut, Mail, ShieldCheck } from "lucide-react";
import { Panel } from "@/components/dashboard/panel";
import { PageHeader } from "@/components/graduate/page-header";
import { coordinatorSignOutAction } from "@/lib/auth/actions";
import { getShellContext } from "@/lib/coordinator/shell-context";
import { CoordinatorPasswordForm } from "./password-form";

/** Account settings for either coordinator role. */
export async function AccountSettings({ role }: { role: "department" | "university" }) {
  await connection();
  const ctx = await getShellContext();
  const rows = [
    { icon: Mail, label: "Email", value: ctx.email },
    { icon: ShieldCheck, label: "Role", value: ctx.roleLabel },
    ...(ctx.departmentName ? [{ icon: Building2, label: "Department", value: ctx.departmentName }] : []),
  ];

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Account" title="Settings" description="Your coordinator account and sign-in." />
      <div className="space-y-6">
        <Panel
          title="Profile"
          description={role === "department" ? "Managed by the university coordinator. Ask them to change your email or department." : undefined}
        >
          <dl className="divide-y">
            {rows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <dt className="w-28 shrink-0 text-sm text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Password" description="Changing it signs you out on your other devices.">
          <CoordinatorPasswordForm role={role} />
        </Panel>

        <Panel title="Sign out" description="End your session on this device.">
          <form action={coordinatorSignOutAction}>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors hover:bg-muted"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
