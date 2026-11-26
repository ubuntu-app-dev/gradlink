import { connection } from "next/server";
import { readSettings } from "@/lib/graduate/graduate-service";
import { LoadNotice, PageHeader } from "./page-header";
import { PasswordForm, PrefsForm, SignOutButton } from "./settings-forms";

const card = "rounded-2xl border bg-white p-6 sm:p-8";

export async function SettingsView() {
  await connection();
  const result = await readSettings();
  if (!result.ok) return <LoadNotice message={result.message} />;
  const { email, prefs } = result.data;
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Account settings"
        description="Your sign-in details and what we send you."
      />
      <section className={card}>
        <h2 className="text-xl font-medium tracking-tight">Sign-in email</h2>
        <p className="mt-3 font-medium break-all">{email}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          To change your email, ask your department coordinator. We check it
          against your university record.
        </p>
      </section>
      <section className={card}>
        <h2 className="mb-6 text-xl font-medium tracking-tight">
          Change password
        </h2>
        <PasswordForm />
      </section>
      <section className={card}>
        <h2 className="mb-6 text-xl font-medium tracking-tight">
          Notifications
        </h2>
        <PrefsForm initial={prefs} />
      </section>
      <section className={card}>
        <h2 className="mb-4 text-xl font-medium tracking-tight">Sign out</h2>
        <SignOutButton />
      </section>
    </div>
  );
}
